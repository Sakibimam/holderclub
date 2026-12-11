import type { Club } from "@/lib/read";
import { type Room, RoomState } from "./RoomState";

/** A room of an open club: the room itself, and beside it what this person can do here. */
export function RoomFloor({ club, room, children }: { club: Club; room: Room; children: React.ReactNode }) {
  return (
    <div className="floor main-first">
      <div className="stack">{children}</div>
      <aside><RoomState clubId={club.id} room={room} token={club.token} symbol={club.symbol} minShares={club.minShares} /></aside>
    </div>
  );
}
