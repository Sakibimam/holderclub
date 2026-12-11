"use client";
import { useReadContract, useReadContracts } from "wagmi";
import { clubAbi, feedAbi, shareAbi } from "./abi";
import { HOLDERCLUB, stockOf } from "./chain";

const live = { refetchInterval: 6_000 } as const;

export const useClubs = () =>
  useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "clubs", query: { ...live, enabled: !!HOLDERCLUB } });

export const useRoster = (clubId: number) =>
  useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "roster", args: [BigInt(clubId)], query: { ...live, enabled: !!HOLDERCLUB } });

/** Value of a number of underlying shares: tokens (shares / multiplier) at the Chainlink NAV per token. */
export function useNav(token: `0x${string}` | undefined) {
  const stock = token ? stockOf(token) : undefined;
  const { data } = useReadContracts({
    allowFailure: false,
    contracts: [
      { address: stock?.feed, abi: feedAbi, functionName: "latestRoundData" },
      { address: stock?.feed, abi: feedAbi, functionName: "decimals" },
      { address: token, abi: shareAbi, functionName: "uiMultiplier" },
    ],
    query: { enabled: !!stock, refetchInterval: 60_000 },
  });
  if (!data) return undefined;
  const [round, decimals, multiplier] = data;
  return (units: bigint) => (Number(units) / 1e8 / (Number(multiplier) / 1e18)) * (Number(round[1]) / 10 ** decimals);
}
