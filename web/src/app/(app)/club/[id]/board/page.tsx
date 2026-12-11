import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Board } from "@/components/Board";
import { Closed } from "@/components/Closed";
import { LockedPin } from "@/components/LockedPin";
import { RoomFloor } from "@/components/RoomFloor";
import { RULES } from "@/lib/chain";
import { getClub } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? `${club.symbol} board` : "Board", description: club && `Notes from verified ${club.symbol} holders, each signed one of the members. Anyone can read.` };
}

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  if (!club.open) {
    return (
      <Closed id={club.id} title="The cork board" room="board">
        <LockedPin composer />
        <p>Anyone can read it. Only a member can pin to it, and no note says which member.</p>
        <p>Your browser builds a zero knowledge proof that you are in the club, and a relayer sends it. Each seat pins up to {RULES.notesPerDay} notes a day, {RULES.maxNoteBytes} bytes each.</p>
      </Closed>
    );
  }
  return (
    <RoomFloor club={club} room="board">
      <Board clubId={club.id} initial={club.open.notes} />
    </RoomFloor>
  );
}
