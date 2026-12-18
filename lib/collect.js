/**
 * Host-side collection for the DeepSeek balance panel.
 * Credentials stay in this process: the browser route only returns formatted
 * numbers, links, and a classified error code.
 */
import {
  BEIJING_OFFSET_SECONDS,
  StatusError,
  beijingRange,
  parseByKeyAmount,
  parseByKeyCost,
  parseEnvelope,
  parseSummary,
  statusErrorCode,
  toNumber,
} from './usage.js'

const API_BALANCE_URL = 'https://api.deepseek.com/user/balance'
const API_KEY_REF = 'DEEPSEEK_API_KEY'
const REQUEST_TIMEOUT_MS = 15000
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

/**
 * @param {number} status
 * @returns {never}
 */
function httpFailure(status) {
  if (status === 401 || status === 403) throw new StatusError('auth')
  throw new StatusError('upstream')
}

/**
 * Fetch JSON with a bounded timeout. Non-2xx responses become classified errors
 * without exposing response bodies outside this module.
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {Record<string, string>} headers
 * @returns {Promise<{ status: number, body: unknown }>}
 */
async function fetchJson(fetchImpl, url, headers) {
  let response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    if (error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new StatusError('timeout')
    }
    throw new StatusError('network')
  }
  if (!response.ok) {
    httpFailure(response.status)
  }
  let text = ''
  try {
    text = await response.text()
  } catch (error) {
    if (error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new StatusError('timeout')
    }
    throw new StatusError('network')
  }
  let body = null
  if (text !== '') {
    try {
      body = JSON.parse(text)
    } catch {
      throw new StatusError('protocol')
    }
  }
  return { status: response.status, body }
}

/**
 * Client identity headers expected by the Platform. The account service owns
 * the token headers for its own queries; usage endpoints are not exposed there,
 * so this plugin composes the same five identity headers around the Host-only
 * session token and never sends that token to the browser.
 * @param {{ requestHeaders?: Record<string, string> }} session
 * @returns {Record<string, string>}
 */
function platformClientHeaders(session) {
  const headers = {}
  if (session.requestHeaders && typeof session.requestHeaders === 'object') {
    for (const [key, value] of Object.entries(session.requestHeaders)) {
      if (typeof value === 'string') headers[key] = value
    }
  }
  const version = String(process.env.DSH_CLIENT_VERSION || process.env.DSH_VERSION || '0.3.0')
  const desktop = process.env.DSH_PROFILE === 'desktop'
  const platform = desktop
    ? process.platform === 'win32' ? 'desktop-win'
      : process.platform === 'darwin' ? 'desktop-mac' : 'desktop-linux'
    : 'web'
  Object.assign(headers, {
    'x-client-bundle-id': '',
    'x-client-platform': platform,
    'x-client-version': version,
    'x-client-locale': 'zh_CN',
    'x-client-timezone-offset': String(-new Date().getTimezoneOffset() * 60),
  })
  return headers
}

/**
 * Only http(s) links reach the rendered panel.
 * @param {unknown} value
 * @returns {string|null}
 */
export function safeLink(value) {
  if (typeof value !== 'string' || value === '') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

/**
 * @param {{ usageUrl?: unknown, topUpUrl?: unknown }|undefined} links
 * @returns {{ usage: string|null, topUp: string|null }}
 */
function safeLinks(links) {
  return {
    usage: safeLink(links && links.usageUrl),
    topUp: safeLink(links && links.topUpUrl),
  }
}

/**
 * Pick the wallet currency to show: funded CNY, funded USD, present CNY, present USD, then first.
 * @param {unknown} infos
 * @returns {{ currency: string, total: number, bonus: number, toppedUp: number }|null}
 */
function chooseBalanceInfo(infos) {
  if (!Array.isArray(infos)) return null
  const rows = []
  for (const info of infos) {
    if (info === null || typeof info !== 'object') continue
    if (typeof info.currency !== 'string' || info.currency.trim() === '') continue
    const total = toNumber(info.total_balance)
    const bonus = toNumber(info.granted_balance)
    const toppedUp = toNumber(info.topped_up_balance)
    if (total === null || bonus === null || toppedUp === null) continue
    rows.push({ currency: info.currency.trim().toUpperCase(), total, bonus, toppedUp })
  }
  if (rows.length === 0) return null
  const funded = rows.filter((row) => row.total > 0)
  const ordered = ['CNY', 'USD']
  return ordered.map((currency) => funded.find((row) => row.currency === currency)).find(Boolean)
    || ordered.map((currency) => rows.find((row) => row.currency === currency)).find(Boolean)
    || funded[0]
    || rows[0]
}

/**
 * Read balance, lifetime spend, and current-month usage through the DSH account.
 * @param {any} account
 * @param {typeof fetch} fetchImpl
 * @param {Date} now
 * @returns {Promise<Record<string, unknown>|null>} null when no account session is available
 */
async function collectAccount(account, fetchImpl, now) {
  let state
  try {
    state = await account.getState()
  } catch {
    throw new StatusError('internal')
  }
  if (!state || state.status !== 'credential-stored') return null
  if (typeof account.getPlatformSession !== 'function') throw new StatusError('internal')

  let session
  try {
    session = await account.getPlatformSession()
  } catch {
    throw new StatusError('auth')
  }
  if (!session || typeof session.token !== 'string' || session.token === '' || typeof session.origin !== 'string') {
    // A stored credential whose session cannot be exported is an account
    // problem, not a signed-out state; do not silently fall back to API keys.
    throw new StatusError('auth')
  }

  let origin
  try {
    const parsed = new URL(session.origin)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new StatusError('internal')
    origin = parsed.origin
  } catch {
    throw new StatusError('internal')
  }

  const range = beijingRange(now)
  // Platform daily buckets are cut in the account timezone, not the legacy
  // monthly endpoint's fixed day labels. A timezone-aware month range also
  // yields the current Beijing day's buckets, so both values stay consistent.
  const query = `?start=${range.monthStartSec}&end=${range.nextMonthStartSec}&tz=${BEIJING_OFFSET_SECONDS}`
  const headers = {
    ...platformClientHeaders(session),
    accept: 'application/json',
    origin,
    referer: `${origin}/usage`,
    'user-agent': USER_AGENT,
    'x-dsh-auth-token': session.token,
  }

  const [summaryResult, amountResult, costResult] = await Promise.allSettled([
    fetchJson(fetchImpl, `${origin}/api/v0/users/get_user_summary`, headers),
    fetchJson(fetchImpl, `${origin}/api/v0/usage/by_api_key/amount${query}`, headers),
    fetchJson(fetchImpl, `${origin}/api/v0/usage/by_api_key/cost${query}`, headers),
  ])
  if (summaryResult.status === 'rejected') throw summaryResult.reason

  const summary = parseSummary(parseEnvelope(summaryResult.value.body))
  const links = safeLinks(state.links)
  const payload = {
    ok: true,
    source: 'account',
    updatedAt: now.toISOString(),
    month: range.monthKey,
    balance: {
      currency: summary.currency,
      toppedUp: summary.toppedUp,
      bonus: summary.bonus,
      total: summary.total,
    },
    spend: {
      currency: summary.currency,
      total: summary.totalCost,
      today: null,
      month: null,
    },
    usage: null,
    usageError: null,
    links,
  }

  try {
    if (amountResult.status === 'rejected') throw amountResult.reason
    if (costResult.status === 'rejected') throw costResult.reason
    const usage = parseByKeyAmount(parseEnvelope(amountResult.value.body), range.dayStartSec, range.dayEndSec)
    const cost = parseByKeyCost(parseEnvelope(costResult.value.body), range.dayStartSec, range.dayEndSec, summary.currency)
    payload.usage = usage
    payload.spend.currency = cost.currency
    payload.spend.today = cost.today
    payload.spend.month = cost.month
    if (cost.currency !== summary.currency) payload.spend.total = null
  } catch (error) {
    // Balance is still useful when the private usage endpoints change or fail.
    payload.usageError = statusErrorCode(error, 'unknown')
  }
  return payload
}

/**
 * Fallback for installations that only configured an API key. The public
 * balance endpoint cannot provide official usage statistics.
 * @param {any} credentials
 * @param {typeof fetch} fetchImpl
 * @param {Date} now
 * @returns {Promise<Record<string, unknown>|null>}
 */
async function collectApiKey(credentials, fetchImpl, now) {
  if (!credentials || typeof credentials.resolve !== 'function') return null
  let credential
  try {
    credential = await credentials.resolve(API_KEY_REF)
  } catch {
    return null
  }
  if (!credential || typeof credential.value !== 'string' || credential.value.trim() === '') return null

  let response
  try {
    response = await fetchJson(fetchImpl, API_BALANCE_URL, {
      accept: 'application/json',
      authorization: `Bearer ${credential.value.trim()}`,
    })
  } catch (error) {
    if (error instanceof StatusError && error.code === 'auth') throw new StatusError('api-key-auth')
    throw error
  }
  const body = response.body
  if (body === null || typeof body !== 'object' || !Array.isArray(body.balance_infos)) {
    throw new StatusError('protocol')
  }
  const balance = chooseBalanceInfo(body.balance_infos)
  if (balance === null) throw new StatusError('protocol')
  return {
    ok: true,
    source: 'api-key',
    updatedAt: now.toISOString(),
    month: null,
    balance,
    spend: null,
    usage: null,
    usageError: 'no-account',
    links: null,
  }
}

/**
 * Collect one complete status payload. An account session is preferred; a
 * configured API key supplies balance-only data when no account session exists.
 * @param {{ account?: any, credentials?: any, fetchImpl?: typeof fetch, now?: Date }} [options]
 * @returns {Promise<Record<string, unknown>>}
 */
export async function collectStatus({ account, credentials, fetchImpl = fetch, now = new Date() } = {}) {
  if (account) {
    const result = await collectAccount(account, fetchImpl, now)
    if (result !== null) return result
  }
  const fallback = await collectApiKey(credentials, fetchImpl, now)
  if (fallback !== null) return fallback
  throw new StatusError('no-account')
}
