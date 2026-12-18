# Blockchain IQ x402 tool for Vercel AI SDK

A single Vercel AI SDK tool that retrieves Blockchain IQ's live market brief through x402 v2 on Base. Alongside the raw provider response and settlement receipt, it returns a deterministic descriptive summary of 24-hour, 7-day, and 30-day momentum, scheduled events, and provider risk flags. The model cannot choose a URL, token, network, seller, or amount.

## Payment guard

Before signing, the client requires all of these to match the published brief quote: `exact`, `eip155:8453`, Base USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`), the documented seller address, and exactly `10000` USDC base units ($0.01). It also applies a $0.01 per-payment cap and rejects redirects. Unexpected requirements fail closed before a signature is created.

The signer is injected by the application. This package never reads a key from disk or environment, and the caller remains responsible for deciding when to fund and invoke it. The returned result includes the API JSON, descriptive summary, and settlement receipt fields. Missing optional market fields stay missing; the summary does not infer zeroes or produce trading recommendations.

## Use

```sh
npm install
```

Pass a viem account that your application already controls:

```js
import { privateKeyToAccount } from 'viem/accounts';
import { createBlockchainIqTools } from './src/index.mjs';

const account = privateKeyToAccount(process.env.AGENT_PRIVATE_KEY);
const { blockchainIqBrief } = createBlockchainIqTools({ account });
const result = await blockchainIqBrief.execute({});
console.log(result.summary, result.data, result.receipt.transaction);
```

Run the guard tests without a wallet or network call:

```sh
npm test
```

The integration calls `GET https://www.blockchainiq.co/api/x402/v1/brief` once and costs $0.01 USDC on Base if the live quote matches the fixed allowlist. Mocked/unit tests do not constitute a contest entry: the sponsor requires a successful real paid call and its transaction hash.

## References

- [Blockchain IQ contest rules](https://promo.blockchainiq.co/happy-holidays/)
- [Blockchain IQ API catalog and payment docs](https://www.blockchainiq.co/agents)
- [Vercel AI SDK tool calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling)
