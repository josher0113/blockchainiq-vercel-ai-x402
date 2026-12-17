export const BRIEF_URL = 'https://www.blockchainiq.co/api/x402/v1/brief';
export const BASE_NETWORK = 'eip155:8453';
export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
export const SELLER_PAY_TO = '0x617dA9383fbA67e86137BC4924b8b7E400fB7C9e';
export const BRIEF_AMOUNT = '10000'; // USDC has 6 decimals: 0.01 USDC.

const normalize = value => String(value ?? '').toLowerCase();

/** Fail closed before the x402 client creates a signature. */
export function assertTrustedBriefPayment(requirements) {
  const r = requirements ?? {};
  const mismatches = [];
  if (normalize(r.scheme) !== 'exact') mismatches.push('scheme');
  if (normalize(r.network) !== BASE_NETWORK.toLowerCase()) mismatches.push('network');
  if (normalize(r.asset) !== USDC_BASE.toLowerCase()) mismatches.push('asset');
  if (normalize(r.payTo) !== SELLER_PAY_TO.toLowerCase()) mismatches.push('payTo');
  if (String(r.amount ?? '') !== BRIEF_AMOUNT) mismatches.push('amount');
  if (mismatches.length) {
    throw new Error(`Refusing x402 payment: unexpected ${mismatches.join(', ')}`);
  }
}
