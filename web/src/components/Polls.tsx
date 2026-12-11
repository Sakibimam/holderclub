"use client";
import { useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { HOLDERCLUB, SENTIMENT_NOTE } from "@/lib/chain";
import { type Poll, toPoll } from "@/lib/poll";
import { PollCard } from "./PollCard";
import { PollForm } from "./PollForm";
import { SeatPanel } from "./SeatPanel";
import { useSeat } from "./useSeat";

export function Polls({ clubId, initial, members, only }: { clubId: number; initial: Poll[]; members: number; only?: number }) {
  const read = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "polls", query: { refetchInterval: 5_000 } });
  const { seat, club } = useSeat(clubId);
  const all = read.data ? read.data.map(toPoll).filter((p) => p.clubId === clubId).reverse() : initial;
  const polls = only === undefined ? all : all.filter((p) => p.id === only);
  const count = club ? Number(club.members) : members;
  const list = (
    <section className="polls">
      {only === undefined && <h2>What holders think</h2>}
      {read.isError && <p className="err">Base did not answer. The tallies read again in a few seconds.</p>}
      {polls.length === 0 && <p className="empty-state">No poll yet. The host or any member can open one.</p>}
      {polls.map((p) => <PollCard key={p.id} poll={p} members={count} onVoted={() => void read.refetch()} />)}
      <p className="soft">{SENTIMENT_NOTE}</p>
      {only === undefined && seat >= 0 && <PollForm clubId={clubId} as="member" onDone={() => void read.refetch()} />}
    </section>
  );
  if (only !== undefined) return list;
  return (
    <div className="floor main-first">
      {list}
      <aside><SeatPanel clubId={clubId} /></aside>
    </div>
  );
}
