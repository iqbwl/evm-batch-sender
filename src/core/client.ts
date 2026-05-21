import {
  createPublicClient,
  createWalletClient,
  http,
  type PublicClient,
  type WalletClient,
  type Transport,
  type Chain,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ChainConfig, getRpcUrl } from "../chains/config.js";

export interface ClientPair {
  publicClient: PublicClient<Transport, Chain>;
  walletClient: WalletClient<Transport, Chain>;
  account: ReturnType<typeof privateKeyToAccount>;
}

export function createClients(chainConfig: ChainConfig): ClientPair {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("PRIVATE_KEY not set in .env file");
  }

  const formattedKey = privateKey.startsWith("0x")
    ? (privateKey as `0x${string}`)
    : (`0x${privateKey}` as `0x${string}`);

  const account = privateKeyToAccount(formattedKey);
  const rpcUrl = getRpcUrl(chainConfig);

  const publicClient = createPublicClient({
    chain: chainConfig.chain,
    transport: http(rpcUrl),
  }) as PublicClient<Transport, Chain>;

  const walletClient = createWalletClient({
    account,
    chain: chainConfig.chain,
    transport: http(rpcUrl),
  }) as WalletClient<Transport, Chain>;

  return { publicClient, walletClient, account };
}
