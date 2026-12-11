import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Closed } from "@/components/Closed";
import { RoomFloor } from "@/components/RoomFloor";
import { Perks } from "@/components/Perks";
import { OPENING } from "@/lib/chain";
import { getClub } from "@/lib/read";

export const revalidate = 15;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club ? `${club.symbol} perks desk` : "Perks desk", description: "Perks for verified holders, claimed once per seat and shown at the door as a ticket." };
}

export default async function PerksPage({ params }: { params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  if (!club.open) {
    const perk = OPENING[club.id].perk;
    return (
      <Closed id={club.id} title="The perks desk" room="perks">
        <article className="stub">
          <h3>{perk.title}</h3>
          <p>{String(perk.supply)} seats, one claim per member. The opening perk of the {club.symbol} club.</p>
        </article>
        <p>A claim is a zero knowledge proof. You keep a secret ticket, the host admits it once at the <Link href="/ticket">ticket desk</Link>.</p>
      </Closed>
    );
  }
  return (
    <RoomFloor club={club} room="perks">
      <Perks clubId={club.id} host={club.open.host} />
    </RoomFloor>
  );
}
