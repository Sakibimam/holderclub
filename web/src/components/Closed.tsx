import { getClub } from "@/lib/read";
import { DoorCheck } from "./DoorCheck";
import { type Room, RoomState } from "./RoomState";

/** A club room before the club contract is published: what happens here, and where this person stands. */
export async function Closed({ id, title, room, children }: { id: number; title: string; room?: Room; children: React.ReactNode }) {
  const club = (await getClub(String(id)))!;
  return (
    <section className="floor main-first">
      <div className="stack">
        <h2>{title}</h2>
        {children}
      </div>
      <aside>
        {room ? <RoomState clubId={club.id} room={room} token={club.token} symbol={club.symbol} minShares={club.minShares} /> : <DoorCheck />}
      </aside>
    </section>
  );
}
