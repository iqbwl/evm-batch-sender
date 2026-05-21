import {
  mainnet,
  bsc,
  polygon,
  arbitrum,
  base,
  type Chain,
} from "viem/chains";

export interface ChainConfig {
  chain: Chain;
  rpcEnvKey: string;
  name: string;
  nativeCurrency: string;
}

export const SUPPORTED_CHAINS: Record<string, ChainConfig> = {
  ethereum: {
    chain: mainnet,
    rpcEnvKey: "ETHEREUM_RPC",
    name: "Ethereum",
    nativeCurrency: "ETH",
  },
  bsc: {
    chain: bsc,
    rpcEnvKey: "BSC_RPC",
    name: "BNB Smart Chain",
    nativeCurrency: "BNB",
  },
  polygon: {
    chain: polygon,
    rpcEnvKey: "POLYGON_RPC",
    name: "Polygon",
    nativeCurrency: "MATIC",
  },
  arbitrum: {
    chain: arbitrum,
    rpcEnvKey: "ARBITRUM_RPC",
    name: "Arbitrum One",
    nativeCurrency: "ETH",
  },
  base: {
    chain: base,
    rpcEnvKey: "BASE_RPC",
    name: "Base",
    nativeCurrency: "ETH",
  },
};

export function getChainConfig(chainName: string): ChainConfig {
  const config = SUPPORTED_CHAINS[chainName.toLowerCase()];
  if (!config) {
    const available = Object.keys(SUPPORTED_CHAINS).join(", ");
    throw new Error(
      `Unsupported chain: "${chainName}". Available chains: ${available}`
    );
  }
  return config;
}

export function getRpcUrl(chainConfig: ChainConfig): string {
  const rpcUrl = process.env[chainConfig.rpcEnvKey];
  if (!rpcUrl) {
    throw new Error(
      `RPC URL not configured. Set ${chainConfig.rpcEnvKey} in your .env file.`
    );
  }
  return rpcUrl;
}
