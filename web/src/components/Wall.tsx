"use client";
import Link from "next/link";
import { useSeat } from "./useSeat";

/** Plates are identical on purpose: that sameness is what a member hides in. Yours is marked only in your browser. */
export function Wall({ clubId, count }: { clubId: number; count: number }) {
  const { commitments, seat } = useSeat(clubId);
  const active = commitments?.filter((c) => c !== 0n);
  const total = active ? active.length : count;
  const mine = active && seat >= 0 ? active.indexOf(commitments![seat]) : -1;
  if (total === 0) return <p className="empty-state">The wall is waiting for its first plate. <Link href={`/club/${clubId}`}>Take the first seat.</Link></p>;
  return (
    <section>
      <h2>{total === 1 ? "1 seat" : `${total} seats`}</h2>
      <ul className="plates" aria-label={`${total} members, all shown identically`}>
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className={i === mine ? "plate mine" : "plate"}>{i === mine ? "Your seat" : "Member"}</li>
        ))}
      </ul>
    </section>
  );
}
