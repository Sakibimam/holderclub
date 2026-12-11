import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Closed } from "@/components/Closed";
import { Note } from "@/components/Note";
import { SeatPanel } from "@/components/SeatPanel";
import { getClub } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? club.name : "Club", description: club && `The ${club.symbol} holders club: board, perks desk and members wall.` };
}

export default async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  const o = club.open;
  if (!o) {
    return (
      <Closed title="Behind this door">
        <ul className="rooms-list">
          <li><Link href={`/club/${club.id}/board`}>The board</Link> <span>Notes from members, signed one of the members.</span></li>
          <li><Link href={`/club/${club.id}/perks`}>The perks desk</Link> <span>{club.symbol} perks, claimed once per seat and shown as a ticket.</span></li>
          <li><Link href={`/club/${club.id}/members`}>The members wall</Link> <span>One identical brass plate for every seat.</span></li>
        </ul>
      </Closed>
    );
  }
  return (
    <div className="floor">
      <div className="stack">
        <h2>Latest from the board</h2>
        {o.notes.length === 0 ? (
          <p className="empty-state">The cork is bare. <Link href={`/club/${club.id}/board`}>Pin the first note.</Link></p>
        ) : (
          <>
            <ul className="notes">{o.notes.slice(0, 4).map((n) => <Note key={n.n} clubId={club.id} {...n} />)}</ul>
            <Link className="more" href={`/club/${club.id}/board`}>Read the whole board</Link>
          </>
        )}
        <h2>On the perks desk</h2>
        {o.perks.length === 0 ? (
          <p className="empty-state">The host has not posted a perk here yet.</p>
        ) : (
          <ul className="rooms-list">
            {o.perks.map((p) => (
              <li key={p.id}>
                <Link href={`/club/${club.id}/perks`}>{p.title}</Link> <span>{String(p.supply - p.claimed)} of {String(p.supply)} seats left</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <aside><SeatPanel clubId={club.id} /></aside>
    </div>
  );
}
