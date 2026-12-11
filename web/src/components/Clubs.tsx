"use client";
import Link from "next/link";
import { HOLDERCLUB, stockOf } from "@/lib/chain";
import { shares, usd } from "@/lib/format";
import { useClubs, useNav, useRoster } from "@/lib/hooks";
import { Plates } from "./Plates";

export function Clubs() {
  const { data: clubs, error } = useClubs();
  if (!HOLDERCLUB) return <p className="muted">The TSLAc, NVDAc and AAPLc clubs open with the Base mainnet launch.</p>;
  if (error) return <p className="err">Could not read the clubs from Base. {error.message.split("\n")[0]}</p>;
  if (!clubs) return <p className="muted">Reading the clubs from Base…</p>;
  return (
    <section className="doors">
      {clubs.map((c, i) => (stockOf(c.token) ? <Door key={i} id={i} token={c.token} min={c.minShares} members={Number(c.members)} /> : null))}
    </section>
  );
}

function Door({ id, token, min, members }: { id: number; token: `0x${string}`; min: bigint; members: number }) {
  const { data: roster } = useRoster(id);
  const nav = useNav(token);
  const symbol = stockOf(token)!.symbol;
  return (
    <Link href={`/club/${id}`} className="door">
      <h2>{symbol}</h2>
      <p className="muted">Door minimum {shares(min)} shares</p>
      <dl>
        <div><dt>Members</dt><dd>{members}</dd></div>
        <div><dt>Held together</dt><dd>{roster ? shares(roster[2]) : "…"}</dd></div>
        <div><dt>At NAV</dt><dd>{roster && nav ? usd(nav(roster[2])) : "…"}</dd></div>
      </dl>
      <Plates count={members} small />
      <span className="enter">Enter the club →</span>
    </Link>
  );
}
