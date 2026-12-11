import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Closed } from "@/components/Closed";
import { Wall } from "@/components/Wall";
import { RULES } from "@/lib/chain";
import { getClub } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? `${club.symbol} members wall` : "Members wall", description: "One identical brass plate for every seat in the club." };
}

export default async function Members({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  const facts = (
    <ul className="rooms-list">
      <li><b>{RULES.seasonSeconds} second season</b> <span>A seat is taken at least {RULES.seasonSeconds} seconds after joining, and the balance is read again, so borrowed shares do not count.</span></li>
      <li><b>Sell and the seat closes</b> <span>Anyone can remove a member whose balance falls below the minimum. The relayer does it before every action.</span></li>
      <li><b>One wallet, one key</b> <span>A wallet that leaves and returns comes back as the same member, with the same spent allowances.</span></li>
    </ul>
  );
  if (!club.open) {
    return <Closed id={club.id} title="The members wall">{facts}</Closed>;
  }
  return (
    <>
      <Wall clubId={club.id} count={club.open.members} />
      <h2>How seats work</h2>
      {facts}
    </>
  );
}
