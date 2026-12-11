import { formatUnits } from "viem";
import { SHARE_DECIMALS } from "./chain";

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const shares = (units: bigint) =>
  Number(formatUnits(units, SHARE_DECIMALS)).toLocaleString("en-US", { maximumFractionDigits: 4 });
export const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
export const when = (seconds: bigint) =>
  new Date(Number(seconds) * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const wholeShares = (units: bigint) => Number(formatUnits(units, SHARE_DECIMALS)).toLocaleString("en-US", { maximumFractionDigits: 0 });
export const bigUsd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
