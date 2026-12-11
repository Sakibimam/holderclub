// Server reads of Base for the pages that show the clubs without a wallet.
import { cache } from "react";
import { parseAbi, type Address } from "viem";
import { clubAbi, feedAbi, shareAbi } from "./abi";
import { HOLDERCLUB, OPENING, stockOf, STOCKS } from "./chain";
import { type Poll, toPoll } from "./poll";
import { pub } from "./server";

export type { Poll };

const supplyAbi = parseAbi(["function totalSupply() view returns (uint256)"]);
const ALL = 4294967295n;

export type Stock = {
  symbol: string;
  token: Address;
  feed: Address;
  price: number; // Chainlink NAV per token, USD
  priceAt: number;
  multiplier: bigint;
  supplyShares: bigint; // underlying shares of the whole token supply on Base, 8 decimals
};

export type Note = { n: number; at: bigint; text: string };
export type Perk = { id: number; supply: bigint; claimed: bigint; title: string };

export type Club = {
  id: number;
  symbol: string;
  token: Address;
  name: string;
  minShares: bigint;
  open: null | { host: Address; members: number; shares: bigint; notes: Note[]; perks: Perk[]; polls: Poll[] };
};

/** USD value of a number of underlying shares: tokens (shares / multiplier) at the NAV per token. */
export const valueOf = (stock: Stock, shares: bigint) => (Number(shares) / 1e8 / (Number(stock.multiplier) / 1e18)) * stock.price;

export const getStocks = cache(async (): Promise<{ block: bigint; stocks: Stock[] }> => {
  const entries = Object.entries(STOCKS);
  const [block, reads] = await Promise.all([
    pub.getBlockNumber(),
    pub.multicall({
      allowFailure: false,
      contracts: entries.flatMap(([token, { feed }]) => [
        { address: feed, abi: feedAbi, functionName: "latestRoundData" } as const,
        { address: feed, abi: feedAbi, functionName: "decimals" } as const,
        { address: token as Address, abi: shareAbi, functionName: "uiMultiplier" } as const,
        { address: token as Address, abi: supplyAbi, functionName: "totalSupply" } as const,
      ]),
    }),
  ]);
  const stocks = entries.map(([token, { symbol, feed }], i) => {
    const round = reads[i * 4] as readonly [bigint, bigint, bigint, bigint, bigint];
    const decimals = reads[i * 4 + 1] as number;
    const multiplier = reads[i * 4 + 2] as bigint;
    const supply = reads[i * 4 + 3] as bigint;
    return {
      symbol,
      token: token as Address,
      feed,
      price: Number(round[1]) / 10 ** decimals,
      priceAt: Number(round[3]),
      multiplier,
      supplyShares: (supply * multiplier) / 10n ** 18n,
    };
  });
  return { block, stocks };
});

/** Every club. Before the contract address is set, the three opening clubs with nothing inside yet. */
export const getClubs = cache(async (): Promise<Club[]> => {
  if (!HOLDERCLUB) return OPENING.map(({ id, symbol, token, name, minShares }) => ({ id, symbol, token, name, minShares, open: null }));
  const [clubs, perks, polls] = await Promise.all([
    pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "clubs" }),
    pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks" }),
    pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "polls" }),
  ]);
  const all = await Promise.all(
    clubs.map(async (c, id) => {
      const stock = stockOf(c.token);
      if (!stock) return null;
      const [[, , shares], posts] = await Promise.all([
        pub.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "roster", args: [BigInt(id)] }),
        pub.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "latestPosts", args: [BigInt(id), ALL] }),
      ]);
      return {
        id,
        symbol: stock.symbol,
        token: c.token,
        name: c.name,
        minShares: c.minShares,
        open: {
          host: c.host,
          members: Number(c.members),
          shares,
          notes: posts.map((p, n) => ({ n, at: p.at, text: p.text })).reverse(),
          perks: perks.map((p, pid) => ({ ...p, id: pid })).filter((p) => p.clubId === BigInt(id)),
          polls: polls.map(toPoll).filter((p) => p.clubId === id).reverse(),
        },
      };
    }),
  );
  return all.filter((c) => c !== null);
});

export const getClub = async (id: string) => (/^\d+$/.test(id) ? (await getClubs()).find((c) => c.id === Number(id)) : undefined);

/** One note by its place on a club's board, which never changes. */
export const getNote = async (id: string, n: string) => {
  const club = await getClub(id);
  const note = /^\d+$/.test(n) ? club?.open?.notes.find((x) => x.n === Number(n)) : undefined;
  return club && note ? { club, note } : undefined;
};

export const getPoll = async (id: string, n: string) => {
  const club = await getClub(id);
  const poll = /^\d+$/.test(n) ? club?.open?.polls.find((x) => x.id === Number(n)) : undefined;
  return club && poll ? { club, poll } : undefined;
};

/** The newest transaction the relayer sent to the club contract, found from its events. */
export const getRelayedTx = cache(async (): Promise<`0x${string}` | undefined> => {
  if (!HOLDERCLUB) return undefined;
  try {
    let to = await pub.getBlockNumber();
    for (let i = 0; i < 20 && to > 0n; i++, to -= 10_000n) {
      const logs = await pub.getContractEvents({
        address: HOLDERCLUB, abi: eventsAbi, fromBlock: to > 9_999n ? to - 9_999n : 0n, toBlock: to,
      });
      const last = logs.at(-1);
      if (last) return last.transactionHash;
    }
  } catch {
    // Public RPCs limit log queries; the page links the contract instead.
  }
  return undefined;
});

const eventsAbi = parseAbi([
  "event Posted(uint256 indexed clubId, uint256 indexed postId)",
  "event Claimed(uint256 indexed perkId, bytes32 ticket)",
  "event Voted(uint256 indexed pollId, uint256 option)",
  "event Activated(uint256 indexed clubId, address indexed wallet)",
]);
