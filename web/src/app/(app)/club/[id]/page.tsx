import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DoorCheck } from "@/components/DoorCheck";
import { GetIn } from "@/components/GetIn";
import { Note } from "@/components/Note";
import { PollCard } from "@/components/PollCard";
import { SeatPanel } from "@/components/SeatPanel";
import { OPENING, POLL_DAYS, RULES, SENTIMENT_NOTE } from "@/lib/chain";
import { getClub, getStocks } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? club.name : "Club", description: club && `The ${club.symbol} holders club: polls, board, perks desk and what it takes to get in.` };
}

export default async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  const { stocks } = await getStocks();
  const stock = stocks.find((s) => s.symbol === club.symbol)!;
  const o = club.open;
  const opening = o ? undefined : OPENING[club.id];
  return (
    <div className="floor main-first">
      <div className="stack">
        <h2>What the holders think</h2>
        {opening && (
          <article className="poll">
            <h3><Link href={`/club/${club.id}/polls`}>{opening.poll.question}</Link></h3>
            <ul className="choices">{opening.poll.options.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="poll-meta">Opening poll. {POLL_DAYS} days of voting from the moment the doors open, one anonymous vote per member.</p>
          </article>
        )}
        {o && (o.polls.length === 0
          ? <p className="empty-state">No poll yet. <Link href={`/club/${club.id}/polls`}>Ask the first question.</Link></p>
          : <PollCard poll={o.polls[0]} members={o.members} />)}
        <p className="soft">{SENTIMENT_NOTE}</p>

        <h2>On the perks desk</h2>
        {opening && (
          <article className="stub">
            <h3>{opening.perk.title}</h3>
            <p>{String(opening.perk.supply)} seats, one claim per member, admitted once at the door.</p>
          </article>
        )}
        {o && o.perks.length === 0 && <p className="empty-state">The host has not posted a perk here yet.</p>}
        {o?.perks.map((p) => (
          <article key={p.id} className="stub">
            <h3><Link href={`/club/${club.id}/perks`}>{p.title}</Link></h3>
            <p>{String(p.supply - p.claimed)} of {String(p.supply)} seats left, one claim per member.</p>
          </article>
        ))}

        <h2>From the board</h2>
        {o && o.notes.length > 0 ? (
          <>
            <ul className="notes">{o.notes.slice(0, 4).map((n) => <Note key={n.n} clubId={club.id} {...n} />)}</ul>
            <Link className="more" href={`/club/${club.id}/board`}>Read the whole board</Link>
          </>
        ) : (
          <p className="empty-state">
            The cork is bare. Members pin up to {RULES.notesPerDay} notes a day, signed one of the members, and <Link href={`/club/${club.id}/board`}>anyone can read them</Link>.
          </p>
        )}
      </div>
      <aside>
        {o ? <SeatPanel clubId={club.id} /> : <DoorCheck />}
        <GetIn symbol={club.symbol} minShares={club.minShares} price={stock.price} open={!!o} />
      </aside>
    </div>
  );
}
