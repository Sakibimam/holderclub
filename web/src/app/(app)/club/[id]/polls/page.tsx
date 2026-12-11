import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Closed } from "@/components/Closed";
import { Polls } from "@/components/Polls";
import { OPENING, POLL_DAYS, SENTIMENT_NOTE } from "@/lib/chain";
import { getClub } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? `${club.symbol} holder polls` : "Holder polls", description: "What proven holders think: one anonymous vote per member, tallied on Base." };
}

export default async function PollsPage({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  if (!club.open) {
    const poll = OPENING[club.id].poll;
    return (
      <Closed id={club.id} title="What holders think">
        <article className="stub">
          <h3>{poll.question}</h3>
          <ul className="choices">{poll.options.map((x) => <li key={x}>{x}</li>)}</ul>
          <p>The opening poll of the {club.symbol} club, open for {POLL_DAYS} days from the moment the doors open.</p>
        </article>
        <p>Every vote comes with a zero knowledge proof of a seat. One per member, counted on Base. {SENTIMENT_NOTE}</p>
      </Closed>
    );
  }
  return <Polls clubId={club.id} initial={club.open.polls} members={club.open.members} />;
}
