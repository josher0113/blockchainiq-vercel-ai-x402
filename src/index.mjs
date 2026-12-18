import { tool } from 'ai';
import { z } from 'zod';
import { wrapFetchWithPayment, x402Client, decodePaymentResponseHeader } from '@x402/fetch';
import { ExactEvmScheme } from '@x402/evm/exact/client';
import { BRIEF_URL, BASE_NETWORK, assertTrustedBriefPayment } from './payment-guard.mjs';
import { buildBriefSummary } from './market-summary.mjs';
export { BRIEF_URL, BASE_NETWORK, USDC_BASE, SELLER_PAY_TO, BRIEF_AMOUNT, assertTrustedBriefPayment } from './payment-guard.mjs';
export { buildBriefSummary } from './market-summary.mjs';

/**
 * Create one fixed, guarded Vercel AI SDK tool. The caller owns the signer and
 * decides how/when to fund it. This factory never loads a key or selects a URL
 * from model input.
 */
export function createBlockchainIqTools({ account, fetchImpl = fetch } = {}) {
  if (!account || typeof account.signTypedData !== 'function') {
    throw new TypeError('Pass a viem Account signer explicitly; the tool does not load private keys.');
  }

  const client = x402Client.fromConfig({
    schemes: [{ network: BASE_NETWORK, client: new ExactEvmScheme(account) }],
    spendControls: { maxAmountPerPayment: 0.01 },
  });
  client.onBeforePaymentCreation(async ({ selectedRequirements }) => {
    try {
      assertTrustedBriefPayment(selectedRequirements);
      return { abort: false };
    } catch (error) {
      return { abort: true, reason: error.message };
    }
  });

  const payFetch = wrapFetchWithPayment(fetchImpl, client);
  return {
    blockchainIqBrief: tool({
      description: 'Fetch the current BTC, ETH, SOL and XRP market brief from Blockchain IQ. This makes exactly one $0.01 USDC x402 call on Base after validating the exact seller, token, network and amount.',
      inputSchema: z.object({}),
      execute: async (_input, { abortSignal } = {}) => {
        const response = await payFetch(BRIEF_URL, {
          method: 'GET',
          headers: { accept: 'application/json' },
          redirect: 'error',
          signal: abortSignal,
        });
        if (!response.ok) throw new Error(`Blockchain IQ returned HTTP ${response.status}; no successful data response.`);
        const receipt = decodePaymentResponseHeader(response.headers.get('payment-response'));
        if (!receipt?.transaction) throw new Error('Paid response did not include a transaction receipt.');
        const data = await response.json();
        return {
          summary: buildBriefSummary(data),
          data,
          receipt: {
            network: receipt.network,
            payer: receipt.payer,
            transaction: receipt.transaction,
          },
        };
      },
    }),
  };
}
