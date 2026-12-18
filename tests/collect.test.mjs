import test from 'node:test'
import assert from 'node:assert/strict'

import { collectStatus, safeLink } from '../lib/collect.js'
import { statusErrorCode } from '../lib/usage.js'

const NOW = new Date('2026-12-18T14:00:00.000Z')

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }
}

function envelope(bizData) {
  return { code: 0, data: { biz_code: 0, biz_data: bizData } }
}

const SUMMARY = envelope({
  normal_wallets: [{ currency: 'CNY', balance: '119.4511722600000000' }],
  bonus_wallets: [{ currency: 'CNY', balance: '0' }],
  total_costs: [{ currency: 'CNY', amount: '386.7968129400000000' }],
})
const AMOUNT = envelope({
  total: [],
  days: [{
    date: '2026-12-18',
    data: [{
      model: 'deepseek-flash',
      usage: [
        { type: 'PROMPT_CACHE_HIT_TOKEN', amount: '94205312' },
        { type: 'PROMPT_CACHE_MISS_TOKEN', amount: '1535756' },
        { type: 'RESPONSE_TOKEN', amount: '547248' },
        { type: 'REQUEST', amount: '381' },
      ],
    }],
  }],
})
const COST = envelope([{
  currency: 'CNY',
  total: [],
  days: [{
    date: '2026-12-18',
    data: [{
      model: 'deepseek-flash',
      usage: [
        { type: 'PROMPT_CACHE_HIT_TOKEN', amount: '1.8841062400000000' },
        { type: 'PROMPT_CACHE_MISS_TOKEN', amount: '1.5357560000000000' },
        { type: 'RESPONSE_TOKEN', amount: '2.1889920000000000' },
        { type: 'REQUEST', amount: '0' },
      ],
    }],
  }],
}])

function fakeAccount(token = 'platform-grant') {
  return {
    getState: async () => ({
      status: 'credential-stored',
      links: {
        usageUrl: 'https://platform.deepseek.com/usage',
        topUpUrl: 'https://platform.deepseek.com/top_up',
      },
    }),
    getPlatformSession: async () => ({
      origin: 'https://platform.deepseek.com',
      token,
      requestHeaders: {},
    }),
  }
}

function fakeFetch(responses) {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), headers: init.headers })
    for (const [needle, response] of responses) {
      if (String(url).includes(needle)) {
        return typeof response === 'function' ? response(url, init) : response
      }
    }
    return jsonResponse({ code: 0, data: { biz_code: 0, biz_data: {} } })
  }
  fetchImpl.calls = calls
  return fetchImpl
}

test('safeLink accepts only http(s) destinations', () => {
  assert.equal(safeLink('https://platform.deepseek.com/usage'), 'https://platform.deepseek.com/usage')
  assert.equal(safeLink('http://127.0.0.1:3000/usage'), 'http://127.0.0.1:3000/usage')
  assert.equal(safeLink('javascript:alert(1)'), null)
  assert.equal(safeLink('data:text/html,hi'), null)
  assert.equal(safeLink(''), null)
  assert.equal(safeLink(null), null)
})

test('collectStatus reads balance, spend, and usage from the DSH account session', async () => {
  const fetchImpl = fakeFetch([
    ['/api/v0/users/get_user_summary', jsonResponse(SUMMARY)],
    ['/api/v0/usage/amount', jsonResponse(AMOUNT)],
    ['/api/v0/usage/cost', jsonResponse(COST)],
  ])
  const payload = await collectStatus({ account: fakeAccount('secret-token'), fetchImpl, now: NOW })

  assert.equal(payload.ok, true)
  assert.equal(payload.source, 'account')
  assert.equal(payload.month, '2026-12')
  assert.deepEqual(payload.balance, {
    currency: 'CNY', toppedUp: 119.45117226, bonus: 0, total: 119.45117226,
  })
  assert.equal(payload.spend.total, 386.79681294)
  assert.equal(payload.spend.month, 5.60885424)
  assert.equal(payload.spend.today, 5.60885424)
  assert.deepEqual(payload.usage.today, { tokens: 96288316, requests: 381 })
  assert.deepEqual(payload.usage.month, { tokens: 96288316, requests: 381 })
  assert.equal(payload.usageError, null)
  assert.equal(payload.links.usage, 'https://platform.deepseek.com/usage')

  const calls = fetchImpl.calls
  assert.equal(calls.length, 3)
  const usageCall = calls.find((call) => call.url.includes('/api/v0/usage/amount'))
  assert.match(usageCall.url, /\?month=12&year=2026$/)
  assert.equal(usageCall.headers['x-dsh-auth-token'], 'secret-token')
  assert.equal(typeof usageCall.headers['x-client-version'], 'string')
  assert.equal(typeof usageCall.headers['x-client-platform'], 'string')
  assert.ok(!JSON.stringify(payload).includes('secret-token'))
})

test('collectStatus keeps balance when the private usage endpoints fail', async () => {
  const fetchImpl = fakeFetch([
    ['/api/v0/users/get_user_summary', jsonResponse(SUMMARY)],
    ['/api/v0/usage/amount', jsonResponse({ code: 0, data: {} }, 500)],
    ['/api/v0/usage/cost', jsonResponse({ code: 0, data: {} }, 500)],
  ])
  const payload = await collectStatus({ account: fakeAccount(), fetchImpl, now: NOW })
  assert.equal(payload.ok, true)
  assert.equal(payload.usage, null)
  assert.equal(payload.usageError, 'upstream')
  assert.equal(payload.spend.total, 386.79681294)
  assert.equal(payload.spend.today, null)
  assert.equal(payload.spend.month, null)
})

test('collectStatus classifies a rejected account grant', async () => {
  const fetchImpl = fakeFetch([
    ['/api/v0/users/get_user_summary', jsonResponse({ code: 40003, data: { biz_code: 40003 } })],
  ])
  await assert.rejects(
    () => collectStatus({ account: fakeAccount(), fetchImpl, now: NOW }),
    (error) => statusErrorCode(error) === 'auth',
  )
})

test('collectStatus does not treat an unreadable account session as signed out', async () => {
  const fetchImpl = fakeFetch([])
  const credentials = { resolve: async () => ({ value: 'sk-test-key' }) }
  await assert.rejects(
    () => collectStatus({
      account: {
        getState: async () => ({ status: 'credential-stored', links: {} }),
        getPlatformSession: async () => { throw new Error('session read failed') },
      },
      credentials,
      fetchImpl,
      now: NOW,
    }),
    (error) => statusErrorCode(error) === 'auth',
  )
  assert.equal(fetchImpl.calls.length, 0)
})

test('collectStatus classifies an unreadable account state as internal', async () => {
  await assert.rejects(
    () => collectStatus({
      account: { getState: async () => { throw new Error('state read failed') } },
      fetchImpl: fakeFetch([]),
      now: NOW,
    }),
    (error) => statusErrorCode(error) === 'internal',
  )
})

test('collectStatus falls back to API-key balance without official usage', async () => {
  const fetchImpl = fakeFetch([
    ['https://api.deepseek.com/user/balance', jsonResponse({
      is_available: true,
      balance_infos: [{
        currency: 'CNY', total_balance: '110.00', granted_balance: '10.00', topped_up_balance: '100.00',
      }],
    })],
  ])
  const credentials = {
    resolve: async (ref) => ref === 'DEEPSEEK_API_KEY' ? { value: 'sk-test-key' } : undefined,
  }
  const payload = await collectStatus({ credentials, fetchImpl, now: NOW })
  assert.equal(payload.ok, true)
  assert.equal(payload.source, 'api-key')
  assert.deepEqual(payload.balance, {
    currency: 'CNY', toppedUp: 100, bonus: 10, total: 110,
  })
  assert.equal(payload.spend, null)
  assert.equal(payload.usage, null)
  assert.equal(payload.usageError, 'no-account')
  assert.equal(payload.links, null)
  assert.equal(fetchImpl.calls.length, 1)
})

test('collectStatus reports a missing account and missing API key', async () => {
  const fetchImpl = fakeFetch([])
  await assert.rejects(
    () => collectStatus({ account: { getState: async () => ({ status: 'signed-out' }) }, fetchImpl, now: NOW }),
    (error) => statusErrorCode(error) === 'no-account',
  )
})

test('collectStatus maps an invalid API key to its own error code', async () => {
  const fetchImpl = fakeFetch([
    ['https://api.deepseek.com/user/balance', jsonResponse({ error: { message: 'bad key' } }, 401)],
  ])
  const credentials = { resolve: async () => ({ value: 'sk-bad' }) }
  await assert.rejects(
    () => collectStatus({ credentials, fetchImpl, now: NOW }),
    (error) => statusErrorCode(error) === 'api-key-auth',
  )
})
