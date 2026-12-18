/**
 * Host half of the DeepSeek balance plugin: one authenticated, read-only
 * route that collects the balance and official usage totals on the server.
 * The browser never receives the account token or API key.
 */
import { collectStatus } from './lib/collect.js'
import { statusErrorCode } from './lib/usage.js'

export const inject = ['webServer']

const STATUS_ROUTE = '/dsh-deepseek-balance/status'
const CACHE_TTL_MS = 10000
const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
}

/**
 * @param {number} status
 * @param {unknown} payload
 * @returns {Response}
 */
function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS })
}

/**
 * @param {string} code
 * @returns {number}
 */
function httpStatusFor(code) {
  if (code === 'no-account') return 503
  if (code === 'auth' || code === 'api-key-auth') return 401
  if (code === 'timeout') return 504
  if (code === 'network' || code === 'upstream' || code === 'protocol') return 502
  return 500
}

export function apply(ctx) {
  /** @type {{ at: number, payload: Record<string, unknown> } | null} */
  let cached = null
  /** @type {Promise<Record<string, unknown>> | null} */
  let inFlight = null

  /**
   * @param {boolean} force
   * @returns {Promise<Record<string, unknown>>}
   */
  function load(force) {
    if (!force && cached !== null && Date.now() - cached.at < CACHE_TTL_MS) {
      return Promise.resolve(cached.payload)
    }
    if (inFlight !== null) return inFlight
    const account = typeof ctx.get === 'function' ? ctx.get('deepseekAccount') : undefined
    const credentials = typeof ctx.get === 'function' ? ctx.get('credentials') : undefined
    const request = collectStatus({ account, credentials })
      .then((payload) => {
        cached = { at: Date.now(), payload }
        return payload
      })
      .finally(() => {
        if (inFlight === request) inFlight = null
      })
    inFlight = request
    return request
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATUS_ROUTE,
    auth: 'required',
    resource: async (request) => {
      let force = false
      try {
        force = new URL(request.url).searchParams.get('refresh') === '1'
      } catch {
        force = false
      }
      try {
        return jsonResponse(200, await load(force))
      } catch (error) {
        const code = statusErrorCode(error, 'internal')
        if (code === 'internal') console.error('[deepseek-balance] status request failed')
        return jsonResponse(httpStatusFor(code), { ok: false, error: { code } })
      }
    },
  }), 'deepseek-balance: status route')
}
