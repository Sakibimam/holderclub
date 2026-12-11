"use client";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { stockOf } from "@/lib/chain";
import { shares, usd } from "@/lib/format";
import { useClubs, useNav, useRoster } from "@/lib/hooks";
import { allIdentities } from "@/lib/identity";
import { Board } from "./Board";
import { Membership } from "./Membership";
import { Perks } from "./Perks";
import { Plates } from "./Plates";

export function Club({ id }: { id: number }) {
  const { data: clubs } = useClubs();
  const { data: roster } = useRoster(id);
  const club = clubs?.[id];
  const nav = useNav(club?.token);
  const { address } = useAccount();
  const [identityVersion, setIdentityVersion] = useState(0);
  const [seat, setSeat] = useState<number>(-1);

  // The member's seat is found from the keys in this browser, with no wallet connected.
  useEffect(() => {
    if (!roster) return;
    const mine = allIdentities(id).map((i) => i.commitment);
    setSeat(roster[1].findIndex((c) => c !== 0n && mine.includes(c)));
  }, [id, roster, identityVersion]);

  if (!club || !roster) return <p className="muted">{clubs && !club ? "No club has this number." : "Reading the club from Base…"}</p>;
  const symbol = stockOf(club.token)?.symbol ?? "shares";
  const [, commitments, total] = roster;
  const active = commitments.filter((c) => c !== 0n);

  return (
    <main>
      <section className="club-head">
        <h1>{club.name}</h1>
        <p>
          <b>{Number(club.members)}</b> {club.members === 1n ? "member holds" : "members hold"} <b>{shares(total)}</b> {symbol} shares together
          {nav ? <>, <b>{usd(nav(total))}</b> at the Chainlink NAV</> : null}. Door minimum {shares(club.minShares)}.
        </p>
        <Plates count={active.length} mine={seat < 0 ? -1 : active.indexOf(commitments[seat])} />
      </section>
      <div className="club-body">
        <Board clubId={id} commitments={commitments} seated={seat >= 0} />
        <aside>
          <Membership clubId={id} club={club} symbol={symbol} wallet={address} commitments={commitments} onIdentity={() => setIdentityVersion((v) => v + 1)} />
          <Perks clubId={id} host={club.host} commitments={commitments} seated={seat >= 0} />
        </aside>
      </div>
    </main>
  );
}
