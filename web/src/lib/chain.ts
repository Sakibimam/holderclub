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

/** Opening polls, asked the week of 2026-12-11. Tallies start at zero and are counted by the contract. */
const OPENING_POLLS: Record<string, { question: string; options: string[] }> = {
  TSLAc: { question: "SpaceX merger talks ended. Good or bad for Tesla holders?", options: ["Good", "Bad", "Too early to say"] },
  NVDAc: { question: "After the late 10-Q and export questions, what is your move on NVIDIA?", options: ["Hold", "Add", "Trim"] },
  AAPLc: { question: "Apple held up while tech slid this month. What is your move?", options: ["Hold", "Add", "Trim"] },
};
export const POLL_DAYS = 7;

/** The three clubs the deploy script opens, in club id order: STOCKS order, same minimum, one opening perk each. */
export const OPENING = Object.entries(STOCKS).map(([token, { symbol }], id) => ({
  id,
  token: token as Address,
  symbol,
  name: `${symbol} Holders Club`,
  minShares: 1_000_000n, // 0.01 share
  perk: { title: `Seat at the ${symbol} holders research session`, supply: 25n },
  poll: OPENING_POLLS[symbol],
}));

/** Contract rules, as written in HolderClub.sol. */
export const RULES = { seasonSeconds: 60, rootTtlSeconds: 120, notesPerDay: 3, maxNoteBytes: 500, maxQuestionBytes: 140, maxOptionBytes: 40 } as const;

export const SENTIMENT_NOTE = "Holder sentiment from club members. It is not a shareholder vote and carries no company right.";

export const basescan = (kind: "address" | "tx", value: string) => `https://basescan.org/${kind}/${value}`;

/** B20 stock tokens use 8 decimals; balanceOfUI is that raw balance scaled to underlying shares. */
export const SHARE_DECIMALS = 8;
