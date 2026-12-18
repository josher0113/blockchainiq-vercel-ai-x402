import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlockchainIqTools } from '../src/index.mjs';
import { assertTrustedBriefPayment, BASE_NETWORK, BRIEF_AMOUNT, SELLER_PAY_TO, USDC_BASE } from '../src/payment-guard.mjs';
import { buildBriefSummary } from '../src/market-summary.mjs';

const valid = {
  scheme: 'exact', network: BASE_NETWORK, asset: USDC_BASE,
  payTo: SELLER_PAY_TO, amount: BRIEF_AMOUNT,
};

test('allows only the exact documented Base USDC quote', () => {
  assert.doesNotThrow(() => assertTrustedBriefPayment(valid));
});

for (const [field, value] of [
  ['scheme', 'upto'],
  ['network', 'eip155:1'],
  ['asset', '0x0000000000000000000000000000000000000001'],
  ['payTo', '0x0000000000000000000000000000000000000002'],
  ['amount', '10001'],
]) {
  test(`rejects an unexpected ${field} before signing`, () => {
    assert.throws(() => assertTrustedBriefPayment({ ...valid, [field]: value }), /Refusing x402 payment/);
  });
}

test('rejects missing requirements', () => {
  assert.throws(() => assertTrustedBriefPayment({}), /Refusing x402 payment/);
});

test('constructs the Vercel AI SDK tool without signing or making a request', () => {
  let fetchCalls = 0;
  const account = {
    address: '0x0000000000000000000000000000000000000001',
    signTypedData: async () => { throw new Error('must not sign during construction'); },
  };
  const tools = createBlockchainIqTools({
    account,
    fetchImpl: async () => { fetchCalls += 1; throw new Error('must not fetch during construction'); },
  });
  assert.equal(typeof tools.blockchainIqBrief.execute, 'function');
  assert.equal(fetchCalls, 0);
});

test('summarizes multi-period momentum, ranks events, and preserves risk flags', () => {
  const summary = buildBriefSummary({
    asOf: '2026-12-18T00:00:00Z',
    coins: [
      { symbol: 'btc', price: 90000, change24h: 1, change7d: -2, change30d: 5 },
      { symbol: 'eth', price: 3000, change24h: -1, change7d: 3, change30d: -4 },
      { symbol: 'xrp', price: null, change24h: null, change7d: null, change30d: null },
    ],
    events: [
      { date: '2026-12-19', time: '08:30', title: 'CPI', category: 'Macro', importance: 3 },
      { date: '2026-12-18', time: '14:00', title: 'FOMC Minutes', category: 'Rates', importance: 2 },
    ],
    flags: ['One high-importance event in the next 48h.'],
  });

  assert.deepEqual(summary.sevenDayLeader, { symbol: 'ETH', changePct: 3 });
  assert.deepEqual(summary.sevenDayLaggard, { symbol: 'BTC', changePct: -2 });
  assert.equal(summary.momentum['24h'].coverage, 2);
  assert.deepEqual(summary.momentum['30d'].leader, { symbol: 'BTC', changePct: 5 });
  assert.deepEqual(summary.upcomingEvents.map(event => event.title), ['CPI', 'FOMC Minutes']);
  assert.deepEqual(summary.riskFlags, ['One high-importance event in the next 48h.']);
  assert.equal(summary.coverage.pricedAssets, 2);
  assert.match(summary.caveat, /not investment advice/i);
});

test('fails soft when the brief has missing or malformed optional fields', () => {
  const summary = buildBriefSummary({ data: { coins: [{ symbol: 'btc', change7d: null }], flags: [7, 'Limited data'] } });
  assert.equal(summary.sevenDayLeader, null);
  assert.deepEqual(summary.upcomingEvents, []);
  assert.deepEqual(summary.riskFlags, ['Limited data']);
  assert.equal(summary.coverage.totalAssets, 1);
});
