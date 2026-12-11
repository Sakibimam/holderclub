import { fallback, http, type Address } from "viem";
import { Attribution } from "ox/erc8021";

export const SEMAPHORE: Address = "0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245";
export const HOLDERCLUB = (process.env.NEXT_PUBLIC_HOLDERCLUB_ADDRESS || undefined) as Address | undefined;

// ERC-8021 data suffix, appended to every transaction this app sends (Base Builder Codes).
const code = process.env.NEXT_PUBLIC_BUILDER_CODE;
export const DATA_SUFFIX = code ? Attribution.toDataSuffix({ codes: [code] }) : undefined;

const rpc = process.env.NEXT_PUBLIC_RPC_URL;
export const transport = () =>
  rpc
    ? http(rpc)
    : fallback([
        http("https://mainnet.base.org"),
        http("https://base-rpc.publicnode.com"),
        http("https://base.drpc.org"),
      ]);

/** Coinbase tokenized stocks with a club, with their Chainlink NAV feeds (api.coinbase.com/v1/tokenized-stocks/nav-feeds). */
export const STOCKS: Record<string, { symbol: string; feed: Address }> = {
  "0xb2000000000000000000001e800a7f5189430cd0": { symbol: "TSLAc", feed: "0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4" },
  "0xb20000000000000000000078ee7ce2fe4908108c": { symbol: "NVDAc", feed: "0x04689a41629776563E6822F76f2e57D148d28513" },
  "0xb200000000000000000000c2e324d24d7eecd1fb": { symbol: "AAPLc", feed: "0x787f13dEa48Db0897CbCDD985de77809D837F988" },
};

export const stockOf = (token: string) => STOCKS[token.toLowerCase()];

/** B20 stock tokens use 8 decimals; balanceOfUI is that raw balance scaled to underlying shares. */
export const SHARE_DECIMALS = 8;
