import { privateKeyToAccount } from 'viem/accounts';
import { createBlockchainIqTools } from './src/index.mjs';

const key = process.env.AGENT_PRIVATE_KEY;
if (!key) throw new Error('Set AGENT_PRIVATE_KEY in your local environment. Never commit it.');

const account = privateKeyToAccount(key);
const tools = createBlockchainIqTools({ account });
const result = await tools.blockchainIqBrief.execute({});
console.log(JSON.stringify({ summary: result.summary, receipt: result.receipt }, null, 2));
