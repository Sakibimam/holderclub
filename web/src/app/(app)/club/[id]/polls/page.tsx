import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Closed } from "@/components/Closed";
import { OpeningPoll } from "@/components/OpeningPoll";
import { RoomFloor } from "@/components/RoomFloor";
import { Polls } from "@/components/Polls";
import { SENTIMENT_NOTE } from "@/lib/chain";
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
    return (
      <Closed id={club.id} title="What holders think" room="polls">
        <OpeningPoll clubId={club.id} />
        <p>Every vote comes with a zero knowledge proof of a seat. One per member, counted on Base. {SENTIMENT_NOTE}</p>
      </Closed>
    );
  }
  return (
    <RoomFloor club={club} room="polls">
      <Polls clubId={club.id} initial={club.open.polls} members={club.open.members} />
    </RoomFloor>
  );
}
