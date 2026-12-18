/**
 * Pure parsing helpers for DeepSeek Platform balance and usage responses.
 * Nothing in this module performs I/O or handles credentials.
 */

export const SHANGHAI_TIME_ZONE = 'Asia/Shanghai'
export const BEIJING_OFFSET_SECONDS = 28800

/** A classified failure that is safe to map to a localized client message. */
export class StatusError extends Error {
  /** @param {'no-account'|'auth'|'api-key-auth'|'network'|'timeout'|'protocol'|'upstream'|'internal'} code */
  constructor(code) {
    super(code)
    this.name = 'StatusError'
    this.code = code
  }
}

/**
 * @param {unknown} error
 * @param {string} fallback
 * @returns {string}
 */
export function statusErrorCode(error, fallback = 'internal') {
  return error instanceof StatusError ? error.code : fallback
}

/**
 * Calendar parts of an instant in China Standard Time. The Platform UI uses
 * UTC+8 day and month buckets, so the plugin reads its clock the same way.
 * @param {Date|number|string} [now]
 * @returns {{ year: number, month: number, day: number, date: string, monthKey: string }}
 */
export function shanghaiParts(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now)
  if (!Number.isFinite(date.getTime())) throw new StatusError('internal')
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SHANGHAI_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const pick = (type) => {
    const part = parts.find((item) => item.type === type)
    return part ? Number(part.value) : NaN
  }
  const year = pick('year')
  const month = pick('month')
  const day = pick('day')
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    throw new StatusError('internal')
  }
  const pad = (value) => String(value).padStart(2, '0')
  return Object.freeze({
    year,
    month,
    day,
    date: `${year}-${pad(month)}-${pad(day)}`,
    monthKey: `${year}-${pad(month)}`,
  })
}

/**
 * Epoch-second boundaries for the current Beijing day and month. The
 * Platform's timezone-aware usage endpoints accept one fixed UTC offset, so
 * these ranges keep day and month totals aligned with China Standard Time.
 * @param {Date|number|string} [now]
 * @returns {{ year: number, month: number, day: number, date: string, monthKey: string, dayStartSec: number, dayEndSec: number, monthStartSec: number, nextMonthStartSec: number }}
 */
export function beijingRange(now = new Date()) {
  const parts = shanghaiParts(now)
  const offsetMs = BEIJING_OFFSET_SECONDS * 1000
  const dayStartMs = Date.UTC(parts.year, parts.month - 1, parts.day) - offsetMs
  const monthStartMs = Date.UTC(parts.year, parts.month - 1, 1) - offsetMs
  const nextMonthStartMs = Date.UTC(parts.year, parts.month, 1) - offsetMs
  return {
    ...parts,
    dayStartSec: Math.floor(dayStartMs / 1000),
    dayEndSec: Math.floor((dayStartMs + 86400000) / 1000),
    monthStartSec: Math.floor(monthStartMs / 1000),
    nextMonthStartSec: Math.floor(nextMonthStartMs / 1000),
  }
}

/**
 * Parse a decimal amount while keeping strings and finite numbers acceptable.
 * @param {unknown} value
 * @returns {number|null}
 */
export function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text === '') return null
  const number = Number(text)
  return Number.isFinite(number) ? number : null
}

/**
 * Remove binary floating-point noise from sums whose source decimals carry
 * at most eight fractional digits (wallet balances and Platform cost rows).
 * @param {number} value
 * @returns {number}
 */
function roundMoney(value) {
  return Math.round(value * 1e8) / 1e8
}

/**
 * Unwrap the Platform envelope: `{ code, data: { biz_code, biz_data } }`.
 * @param {unknown} body
 * @returns {unknown} `biz_data`
 * @throws {StatusError}
 */
export function parseEnvelope(body) {
  if (body === null || typeof body !== 'object') throw new StatusError('protocol')
  const code = body.code
  if (code !== undefined && code !== null && code !== 0) {
    if (code === 40002 || code === 40003) throw new StatusError('auth')
    throw new StatusError('upstream')
  }
  const data = body.data
  if (data === null || typeof data !== 'object') throw new StatusError('protocol')
  const bizCode = data.biz_code
  if (bizCode !== undefined && bizCode !== null && bizCode !== 0) {
    if (bizCode === 40002 || bizCode === 40003) throw new StatusError('auth')
    throw new StatusError('upstream')
  }
  if (!Object.prototype.hasOwnProperty.call(data, 'biz_data')) throw new StatusError('protocol')
  return data.biz_data
}

/**
 * Sum wallet rows by currency, ignoring malformed rows.
 * @param {unknown} rows
 * @returns {Map<string, number>|null} null when the field is present but not an array
 */
function sumWallets(rows) {
  if (rows === undefined || rows === null) return new Map()
  if (!Array.isArray(rows)) return null
  const totals = new Map()
  for (const row of rows) {
    if (row === null || typeof row !== 'object') continue
    if (typeof row.currency !== 'string' || row.currency.trim() === '') continue
    const amount = toNumber(row.balance)
    if (amount === null) continue
    const currency = row.currency.trim().toUpperCase()
    totals.set(currency, (totals.get(currency) || 0) + amount)
  }
  return totals
}

/**
 * Sum official cumulative costs for one currency.
 * @param {unknown} rows
 * @param {string} currency
 * @returns {number|null} null when no cost row for that currency exists
 */
function totalCostOf(rows, currency) {
  if (!Array.isArray(rows)) return null
  let found = false
  let sum = 0
  for (const row of rows) {
    if (row === null || typeof row !== 'object') continue
    if (String(row.currency || '').trim().toUpperCase() !== currency) continue
    const amount = toNumber(row.amount)
    if (amount === null) continue
    found = true
    sum += amount
  }
  return found ? roundMoney(sum) : null
}

/**
 * Project `normal_wallets` (top-up), `bonus_wallets` (granted), and
 * `total_costs` from a `get_user_summary` payload.
 * @param {unknown} biz
 * @returns {{ currency: string, toppedUp: number, bonus: number, total: number, totalCost: number|null }}
 * @throws {StatusError}
 */
export function parseSummary(biz) {
  if (biz === null || typeof biz !== 'object') throw new StatusError('protocol')
  const hasNormal = Object.prototype.hasOwnProperty.call(biz, 'normal_wallets')
  const hasBonus = Object.prototype.hasOwnProperty.call(biz, 'bonus_wallets')
  if (!hasNormal && !hasBonus) throw new StatusError('protocol')
  const toppedUp = sumWallets(biz.normal_wallets)
  const bonus = sumWallets(biz.bonus_wallets)
  if (toppedUp === null || bonus === null) throw new StatusError('protocol')

  const currencies = new Set([...toppedUp.keys(), ...bonus.keys()])
  const totalOf = (currency) => (toppedUp.get(currency) || 0) + (bonus.get(currency) || 0)
  const ordered = ['CNY', 'USD']
  const currency = ordered.find((item) => currencies.has(item) && totalOf(item) > 0)
    || ordered.find((item) => currencies.has(item))
    || Array.from(currencies)[0]
    || 'CNY'

  return {
    currency,
    toppedUp: roundMoney(toppedUp.get(currency) || 0),
    bonus: roundMoney(bonus.get(currency) || 0),
    total: roundMoney(totalOf(currency)),
    totalCost: totalCostOf(biz.total_costs, currency),
  }
}

/**
 * Turn the loose `biz_data` shapes into an array of objects.
 * @param {unknown} biz
 * @returns {Record<string, unknown>[]}
 */
function rootsOf(biz) {
  if (Array.isArray(biz)) return biz.filter((item) => item !== null && typeof item === 'object')
  return biz !== null && typeof biz === 'object' ? [/** @type {Record<string, unknown>} */ (biz)] : []
}

/**
 * @param {unknown} usage
 * @returns {{ tokens: number, requests: number }}
 */
function amountTotals(usage) {
  let cacheHit = 0
  let cacheMiss = 0
  let prompt = 0
  let response = 0
  let requests = 0
  if (!Array.isArray(usage)) return { tokens: 0, requests: 0 }
  for (const item of usage) {
    if (item === null || typeof item !== 'object') continue
    const type = String(item.type || '').toUpperCase()
    const amount = toNumber(item.amount)
    if (amount === null) continue
    if (type === 'REQUEST') requests += amount
    else if (type === 'PROMPT_CACHE_HIT_TOKEN') cacheHit += amount
    else if (type === 'PROMPT_CACHE_MISS_TOKEN') cacheMiss += amount
    else if (type === 'RESPONSE_TOKEN') response += amount
    else if (type === 'PROMPT_TOKEN') prompt += amount
  }
  // PROMPT_TOKEN is a legacy aggregate; when cache buckets exist it would double-count.
  const tokens = cacheHit + cacheMiss + response + (cacheHit + cacheMiss === 0 ? prompt : 0)
  return { tokens, requests }
}

/**
 * @param {unknown} usage
 * @returns {number}
 */
function costTotal(usage) {
  if (!Array.isArray(usage)) return 0
  let sum = 0
  for (const item of usage) {
    if (item === null || typeof item !== 'object') continue
    if (String(item.type || '').toUpperCase() === 'REQUEST') continue
    const amount = toNumber(item.amount)
    if (amount !== null) sum += amount
  }
  return sum
}

/**
 * Parse `/api/v0/usage/amount`. Each day contains per-model usage rows.
 * @param {unknown} biz
 * @param {string} todayKey - `YYYY-MM-DD` in UTC+8
 * @returns {{ month: { tokens: number, requests: number }, today: { tokens: number, requests: number } }}
 * @throws {StatusError}
 */
export function parseUsageAmount(biz, todayKey) {
  const roots = rootsOf(biz)
  if (roots.length === 0 || !roots.some((root) => Array.isArray(root.days))) {
    throw new StatusError('protocol')
  }
  let monthTokens = 0
  let monthRequests = 0
  let todayTokens = 0
  let todayRequests = 0
  for (const root of roots) {
    if (!Array.isArray(root.days)) continue
    for (const day of root.days) {
      if (day === null || typeof day !== 'object' || typeof day.date !== 'string') continue
      let dayTokens = 0
      let dayRequests = 0
      const models = Array.isArray(day.data) ? day.data : []
      for (const model of models) {
        const totals = amountTotals(model && model.usage)
        dayTokens += totals.tokens
        dayRequests += totals.requests
      }
      monthTokens += dayTokens
      monthRequests += dayRequests
      if (day.date === todayKey) {
        todayTokens += dayTokens
        todayRequests += dayRequests
      }
    }
  }
  return {
    month: { tokens: monthTokens, requests: monthRequests },
    today: { tokens: todayTokens, requests: todayRequests },
  }
}

/**
 * Parse `/api/v0/usage/cost`. The endpoint returns one entry per currency;
 * prefer the balance currency so every amount in the panel matches.
 * @param {unknown} biz
 * @param {string} todayKey - `YYYY-MM-DD` in UTC+8
 * @param {string} [preferredCurrency]
 * @returns {{ currency: string, month: number, today: number }}
 * @throws {StatusError}
 */
export function parseUsageCost(biz, todayKey, preferredCurrency) {
  const roots = rootsOf(biz)
  if (roots.length === 0) throw new StatusError('protocol')
  const wanted = String(preferredCurrency || '').toUpperCase()
  const withDays = roots.filter((root) => Array.isArray(root.days))
  if (withDays.length === 0) throw new StatusError('protocol')
  const selected = withDays.find((root) => String(root.currency || '').toUpperCase() === wanted) || withDays[0]
  let month = 0
  let today = 0
  for (const day of selected.days) {
    if (day === null || typeof day !== 'object' || typeof day.date !== 'string') continue
    let dayCost = 0
    const models = Array.isArray(day.data) ? day.data : []
    for (const model of models) dayCost += costTotal(model && model.usage)
    month += dayCost
    if (day.date === todayKey) today += dayCost
  }
  return {
    currency: String(selected.currency || wanted || 'CNY').toUpperCase(),
    month: roundMoney(month),
    today: roundMoney(today),
  }
}

/**
 * Project a timezone-aware `/usage/by_api_key/amount` payload. Every series
 * and hourly/daily bucket contributes to the month; buckets stamped inside
 * the supplied Beijing-day range also contribute to today.
 * @param {unknown} biz
 * @param {number} dayStartSec
 * @param {number} dayEndSec
 * @returns {{ month: { tokens: number, requests: number }, today: { tokens: number, requests: number } }}
 * @throws {StatusError}
 */
export function parseByKeyAmount(biz, dayStartSec, dayEndSec) {
  const roots = Array.isArray(biz) ? biz.filter((item) => item !== null && typeof item === 'object') : biz !== null && typeof biz === 'object' ? [biz] : []
  if (roots.length === 0 || !roots.some((root) => Array.isArray(root.series))) {
    throw new StatusError('protocol')
  }
  let monthTokens = 0
  let monthRequests = 0
  let todayTokens = 0
  let todayRequests = 0
  const add = (tokens, requests, inToday) => {
    monthTokens += tokens
    monthRequests += requests
    if (inToday) {
      todayTokens += tokens
      todayRequests += requests
    }
  }
  for (const root of roots) {
    for (const series of Array.isArray(root.series) ? root.series : []) {
      for (const bucket of Array.isArray(series.buckets) ? series.buckets : []) {
        if (bucket === null || typeof bucket !== 'object') continue
        const usage = bucket.usage
        if (usage === null || typeof usage !== 'object') continue
        let cacheHit = 0
        let cacheMiss = 0
        let prompt = 0
        let response = 0
        let requests = 0
        for (const [rawType, rawAmount] of Object.entries(usage)) {
          const type = String(rawType).toUpperCase()
          const amount = toNumber(rawAmount)
          if (amount === null) continue
          if (type === 'REQUEST') requests += amount
          else if (type === 'PROMPT_CACHE_HIT_TOKEN') cacheHit += amount
          else if (type === 'PROMPT_CACHE_MISS_TOKEN') cacheMiss += amount
          else if (type === 'RESPONSE_TOKEN') response += amount
          else if (type === 'PROMPT_TOKEN') prompt += amount
        }
        const tokens = cacheHit + cacheMiss + response + (cacheHit + cacheMiss === 0 ? prompt : 0)
        const time = toNumber(bucket.time)
        const inToday = time !== null && time >= dayStartSec && time < dayEndSec
        add(tokens, requests, inToday)
      }
    }
  }
  return {
    month: { tokens: monthTokens, requests: monthRequests },
    today: { tokens: todayTokens, requests: todayRequests },
  }
}

/**
 * Project a timezone-aware `/usage/by_api_key/cost` payload. Cost entries are
 * grouped under `data` by currency in the live response; a bare entry or an
 * array accepted by older builds is also handled.
 * @param {unknown} biz
 * @param {number} dayStartSec
 * @param {number} dayEndSec
 * @param {string} [preferredCurrency]
 * @returns {{ currency: string, month: number, today: number }}
 * @throws {StatusError}
 */
export function parseByKeyCost(biz, dayStartSec, dayEndSec, preferredCurrency) {
  let roots = []
  if (Array.isArray(biz)) roots = biz
  else if (biz !== null && typeof biz === 'object' && Array.isArray(biz.data)) roots = biz.data
  else if (biz !== null && typeof biz === 'object' && Array.isArray(biz.series)) roots = [biz]
  if (roots.length === 0) throw new StatusError('protocol')

  const totals = new Map()
  for (const entry of roots) {
    if (entry === null || typeof entry !== 'object') continue
    const currency = String(entry.currency || '').trim().toUpperCase() || 'CNY'
    if (!totals.has(currency)) totals.set(currency, { month: 0, today: 0 })
    const row = totals.get(currency)
    for (const series of Array.isArray(entry.series) ? entry.series : []) {
      for (const bucket of Array.isArray(series.buckets) ? series.buckets : []) {
        if (bucket === null || typeof bucket !== 'object') continue
        const amount = toNumber(bucket.cost)
        if (amount === null) continue
        row.month += amount
        const time = toNumber(bucket.time)
        if (time !== null && time >= dayStartSec && time < dayEndSec) row.today += amount
      }
    }
  }
  if (totals.size === 0) throw new StatusError('protocol')
  const wanted = String(preferredCurrency || '').trim().toUpperCase()
  const currency = totals.has(wanted) ? wanted : Array.from(totals.keys())[0]
  const row = totals.get(currency)
  return { currency, month: roundMoney(row.month), today: roundMoney(row.today) }
}
