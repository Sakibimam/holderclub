"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient, useReadContract } from "wagmi";
import { isSpent } from "@/lib/action";
import { clubAbi, shareAbi } from "@/lib/abi";
import { HOLDERCLUB, RULES } from "@/lib/chain";
import { shares } from "@/lib/format";
import { allIdentities } from "@/lib/identity";
import { useSeat } from "./useSeat";
import { WalletPicker } from "./WalletPicker";
import { useWallet } from "./useWallet";

export type Room = "board" | "polls" | "perks";
const ALLOWANCE: Record<Room, string> = {
  board: `${RULES.notesPerDay} notes a day, ${RULES.maxNoteBytes} bytes each.`,
  polls: "One vote per poll. Nobody can see which one was yours.",
  perks: "One claim per perk. The ticket stays in this browser.",
};

/** What this person can do in this room: their seat, then what is left of their allowance. */
export function RoomState({ clubId, room, token, symbol, minShares }: { clubId: number; room: Room; token: `0x${string}`; symbol: string; minShares: bigint }) {
  const address = useWallet();
  const { commitments, seat } = useSeat(clubId);
  const client = usePublicClient()!;
  const balance = useReadContract({ address: token, abi: shareAbi, functionName: "balanceOfUI", args: address && [address], query: { enabled: !!address } });
  const seated = seat >= 0;

  const left = useQuery({
    queryKey: ["room", HOLDERCLUB, clubId, room, seat],
    enabled: seated && !!commitments,
    refetchInterval: 6_000,
    queryFn: async () => {
      const identity = allIdentities(clubId).find((i) => i.commitment === commitments![seat])!;
      const club = { address: HOLDERCLUB!, abi: clubAbi } as const;
      if (room === "board") {
        const day = (await client.getBlock()).timestamp / 86_400n;
        let free = 0;
        for (let slot = 0; slot < RULES.notesPerDay; slot++) {
          const scope = await client.readContract({ ...club, functionName: "postScope", args: [BigInt(clubId), day, BigInt(slot)] });
          if (!(await isSpent(client, identity, scope))) free++;
        }
        return `${free} of ${RULES.notesPerDay} notes left today`;
      }
      if (room === "polls") {
        const polls = await client.readContract({ ...club, functionName: "polls" });
        const now = (await client.getBlock()).timestamp;
        let waiting = 0;
        for (const [id, p] of polls.entries()) {
          if (p.clubId !== BigInt(clubId) || p.closesAt <= now) continue;
          const scope = await client.readContract({ ...club, functionName: "voteScope", args: [BigInt(id)] });
          if (!(await isSpent(client, identity, scope))) waiting++;
        }
        return waiting === 1 ? "1 poll waiting for your vote" : `${waiting} polls waiting for your vote`;
      }
      const perks = await client.readContract({ ...club, functionName: "perks" });
      let open = 0;
      let claimed = 0;
      for (const [id, p] of perks.entries()) {
        if (p.clubId !== BigInt(clubId)) continue;
        const scope = await client.readContract({ ...club, functionName: "claimScope", args: [BigInt(id)] });
        if (await isSpent(client, identity, scope)) claimed++;
        else if (p.claimed < p.supply) open++;
      }
      return `${claimed} claimed, ${open} left to claim`;
    },
  });

  return (
    <section className="panel">
      <h3>{seated ? "Your seat" : "You at this door"}</h3>
      {seated && <p className="big-state">{left.data ?? (left.isError ? "Base did not answer" : "Reading your seat from Base")}</p>}
      {!seated && address && (
        <p>
          {balance.data === undefined
            ? "Reading your shares from the token"
            : `This wallet holds ${shares(balance.data)} ${symbol}. ${balance.data >= minShares ? "The door opens for it." : `The door asks ${shares(minShares)}.`}`}
        </p>
      )}
      {!seated && !address && <p>Connect a wallet to see where you stand. Reading a balance signs nothing.</p>}
      <p className="soft">{ALLOWANCE[room]}</p>
      {!seated && !address && <WalletPicker className="btn brass" />}
      {!seated && HOLDERCLUB && <Link className="more" href={`/club/${clubId}`}>Take a seat at the door</Link>}
      {!HOLDERCLUB && <p className="soft">Seats open when the club contract is published on Base.</p>}
    </section>
  );
}
