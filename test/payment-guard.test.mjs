import test from 'node:test';
import assert from 'node:assert/strict';
import { assertTrustedBriefPayment, BASE_NETWORK, BRIEF_AMOUNT, SELLER_PAY_TO, USDC_BASE } from '../src/payment-guard.mjs';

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
