import test from 'node:test'
import assert from 'node:assert/strict'

import {
  beijingRange,
  parseByKeyAmount,
  parseByKeyCost,
  parseEnvelope,
  parseSummary,
  parseUsageAmount,
  parseUsageCost,
  shanghaiParts,
  statusErrorCode,
} from '../lib/usage.js'

const envelope = (bizData, overrides = {}) => ({
  code: 0,
  data: { biz_code: 0, biz_data: bizData, ...overrides },
})

function failureCode(fn) {
  try {
    fn()
    return 'no-error'
  } catch (error) {
    return statusErrorCode(error)
  }
}

test('shanghaiParts uses the UTC+8 calendar at a month boundary', () => {
  const parts = shanghaiParts(new Date('2026-12-31T16:30:00.000Z'))
  assert.equal(parts.date, '2027-01-01')
  assert.equal(parts.monthKey, '2027-01')
  assert.equal(parts.year, 2027)
  assert.equal(parts.month, 1)
})

test('beijingRange returns exact UTC+8 day and month boundaries', () => {
  const range = beijingRange(new Date('2026-12-18T16:31:46.000Z'))
  assert.equal(range.date, '2026-12-19')
  assert.equal(range.monthKey, '2026-12')
  assert.equal(range.dayStartSec, 1797609600)
  assert.equal(new Date(range.dayStartSec * 1000).toISOString(), '2026-12-18T16:00:00.000Z')
  assert.equal(new Date(range.dayEndSec * 1000).toISOString(), '2026-12-19T16:00:00.000Z')
  assert.equal(new Date(range.monthStartSec * 1000).toISOString(), '2026-11-30T16:00:00.000Z')
  assert.equal(new Date(range.nextMonthStartSec * 1000).toISOString(), '2026-12-31T16:00:00.000Z')
})

test('parseByKeyAmount attributes only buckets inside the Beijing day to today', () => {
  const dayStart = 1797609600
  const usage = parseByKeyAmount({
    series: [{
      buckets: [
        { time: dayStart, usage: { PROMPT_CACHE_HIT_TOKEN: 100, RESPONSE_TOKEN: 10, REQUEST: 3, PROMPT_TOKEN: 999 } },
        { time: dayStart + 86400, usage: { PROMPT_TOKEN: 40, REQUEST: 5 } },
      ],
    }],
  }, dayStart, dayStart + 86400)
  assert.deepEqual(usage.today, { tokens: 110, requests: 3 })
  assert.deepEqual(usage.month, { tokens: 150, requests: 8 })
})

test('parseByKeyCost sums currency buckets and prefers the balance currency', () => {
  const dayStart = 1797609600
  const cost = parseByKeyCost({
    data: [
      {
        currency: 'USD',
        series: [{ buckets: [{ time: dayStart, cost: '9' }] }],
      },
      {
        currency: 'CNY',
        series: [{
          buckets: [
            { time: dayStart, cost: '1.5' },
            { time: dayStart + 86400, cost: '2' },
          ],
        }],
      },
    ],
  }, dayStart, dayStart + 86400, 'CNY')
  assert.deepEqual(cost, { currency: 'CNY', month: 3.5, today: 1.5 })
})

test('parseEnvelope returns biz_data and classifies envelope failures', () => {
  assert.deepEqual(parseEnvelope(envelope({ any: true })), { any: true })
  assert.equal(failureCode(() => parseEnvelope({ code: 40003, data: {} })), 'auth')
  assert.equal(failureCode(() => parseEnvelope(envelope({}, { biz_code: 40002 }))), 'auth')
  assert.equal(failureCode(() => parseEnvelope({ code: 500, data: {} })), 'upstream')
  assert.equal(failureCode(() => parseEnvelope({ code: 0, data: {} })), 'protocol')
  assert.equal(failureCode(() => parseEnvelope(null)), 'protocol')
})

test('parseSummary separates top-up and bonus wallets and keeps the official total cost', () => {
  const summary = parseSummary({
    normal_wallets: [{ currency: 'CNY', balance: '119.4511722600000000' }],
    bonus_wallets: [{ currency: 'CNY', balance: '5.5' }],
    total_costs: [{ currency: 'CNY', amount: '386.7968129400000000' }],
  })
  assert.equal(summary.currency, 'CNY')
  assert.equal(summary.toppedUp, 119.45117226)
  assert.equal(summary.bonus, 5.5)
  assert.equal(summary.total, 124.95117226)
  assert.equal(summary.totalCost, 386.79681294)
})

test('parseSummary prefers funded currency and falls back when only another currency exists', () => {
  const usd = parseSummary({
    normal_wallets: [{ currency: 'CNY', balance: '0' }, { currency: 'USD', balance: '3.25' }],
    bonus_wallets: [{ currency: 'USD', balance: '1' }],
    total_costs: [{ currency: 'USD', amount: '12.5' }, { currency: 'CNY', amount: '99' }],
  })
  assert.equal(usd.currency, 'USD')
  assert.equal(usd.toppedUp, 3.25)
  assert.equal(usd.bonus, 1)
  assert.equal(usd.total, 4.25)
  assert.equal(usd.totalCost, 12.5)

  const empty = parseSummary({ normal_wallets: [], bonus_wallets: [] })
  assert.deepEqual(empty, { currency: 'CNY', toppedUp: 0, bonus: 0, total: 0, totalCost: null })
})

test('parseUsageAmount sums token buckets without double-counting PROMPT_TOKEN', () => {
  const usage = parseUsageAmount({
    total: [],
    days: [
      {
        date: '2026-12-18',
        data: [{
          model: 'deepseek-flash',
          usage: [
            { type: 'PROMPT_TOKEN', amount: '0' },
            { type: 'PROMPT_CACHE_HIT_TOKEN', amount: '100' },
            { type: 'PROMPT_CACHE_MISS_TOKEN', amount: '20' },
            { type: 'RESPONSE_TOKEN', amount: '7' },
            { type: 'REQUEST', amount: '3' },
          ],
        }],
      },
      {
        date: '2026-12-17',
        data: [{
          model: 'deepseek-flash',
          usage: [
            { type: 'PROMPT_TOKEN', amount: '40' },
            { type: 'RESPONSE_TOKEN', amount: '2' },
            { type: 'REQUEST', amount: '1' },
          ],
        }],
      },
    ],
  }, '2026-12-18')
  assert.deepEqual(usage.today, { tokens: 127, requests: 3 })
  assert.deepEqual(usage.month, { tokens: 169, requests: 4 })
})

test('parseUsageCost selects the balance currency and sums non-REQUEST rows', () => {
  const cost = parseUsageCost([
    {
      currency: 'USD',
      days: [{ date: '2026-12-18', data: [{ usage: [{ type: 'RESPONSE_TOKEN', amount: '9' }] }] }],
    },
    {
      currency: 'CNY',
      days: [
        { date: '2026-12-01', data: [{ usage: [{ type: 'PROMPT_CACHE_HIT_TOKEN', amount: '1.25' }] }] },
        {
          date: '2026-12-18',
          data: [{
            usage: [
              { type: 'PROMPT_CACHE_HIT_TOKEN', amount: '1.5' },
              { type: 'RESPONSE_TOKEN', amount: '2.25' },
              { type: 'REQUEST', amount: '0' },
            ],
          }],
        },
      ],
    },
  ], '2026-12-18', 'CNY')
  assert.equal(cost.currency, 'CNY')
  assert.equal(cost.month, 5)
  assert.equal(cost.today, 3.75)
})
