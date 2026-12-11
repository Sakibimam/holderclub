"use client";
import Link from "next/link";
import { useState } from "react";
import { parseUnits, toBytes } from "viem";
import { useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { basescan, HOLDERCLUB, OPENING, SHARE_DECIMALS, stockOf } from "@/lib/chain";
import { shares } from "@/lib/format";
import { useClubs } from "@/lib/hooks";
import { useClubWrite } from "@/lib/write";
import { PollForm } from "./PollForm";
import { WalletPicker } from "./WalletPicker";
import { useWallet } from "./useWallet";

export function HostDesk() {
  const address = useWallet();
  const clubs = useClubs();
  const perks = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks", query: { enabled: !!HOLDERCLUB, refetchInterval: 6_000 } });
  const mine = (clubs.data ?? []).map((c, id) => ({ ...c, id })).filter((c) => c.host === address);

  return (
    <main className="room">
      <h1 className="room-title">Host a perk for holders</h1>
      <p className="lede">Research sessions, product access, a seat at the table. Members claim with a proof and you admit the ticket, never learning who they are.</p>
      <section className="split">
        <ol className="how-host">
          <li><b>Open a club or use yours</b> <span>One stock, one minimum, one name. Your wallet is its host.</span></li>
          <li><b>Post a perk with a number of seats</b> <span>Each member can claim it once.</span></li>
          <li><b>Admit tickets at the desk</b> <span>Paste the code, press Admit. It passes once.</span></li>
          <li><b>Ask your holders</b> <span>Open a poll and read what proven holders think, one vote each.</span></li>
        </ol>
        <div className="stack">
          {!HOLDERCLUB && (
            <div className="panel">
              <h3>Opening perks</h3>
              <ul className="rooms-list">
                {OPENING.map((c) => <li key={c.id}><b>{c.symbol}</b> <span>{c.perk.title}, {String(c.perk.supply)} seats.</span></li>)}
              </ul>
              <p className="soft">Hosting opens with the club contract on Base.</p>
            </div>
          )}
          {HOLDERCLUB && !address && (
            <div className="panel">
              <h3>Your desk</h3>
              <p>Connect the wallet you host with.</p>
              <WalletPicker className="btn brass" />
            </div>
          )}
          {HOLDERCLUB && address && (clubs.isPending || perks.isPending) && <p className="soft">Reading your clubs from Base</p>}
          {HOLDERCLUB && (clubs.isError || perks.isError) && <p className="err">Base did not answer. The desk reads again in a few seconds.</p>}
          {HOLDERCLUB && address && clubs.data && mine.length === 0 && <p className="empty-state">This wallet hosts no club yet. Open one below.</p>}
          {address && mine.map((c) => (
            <article key={c.id} className="panel">
              <h3><Link href={`/club/${c.id}`}>{c.name}</Link></h3>
              <p className="soft">{stockOf(c.token)?.symbol}, {shares(c.minShares)} share minimum, {String(c.members)} members</p>
              <ul className="rooms-list">
                {(perks.data ?? []).map((p, id) => ({ ...p, id })).filter((p) => p.clubId === BigInt(c.id)).map((p) => (
                  <li key={p.id}><b>{p.title}</b> <span>{String(p.claimed)} of {String(p.supply)} claimed</span></li>
                ))}
              </ul>
              <PostPerk clubId={c.id} onDone={() => void perks.refetch()} />
              <PollForm clubId={c.id} as="host" onDone={() => {}} />
              <Link className="more" href={`/club/${c.id}/polls`}>See the poll results</Link>
              <Link className="more" href="/ticket">Admit tickets at the desk</Link>
            </article>
          ))}
          {HOLDERCLUB && address && <OpenClub onDone={() => void clubs.refetch()} />}
        </div>
      </section>
    </main>
  );
}

function PostPerk({ clubId, onDone }: { clubId: number; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [seats, setSeats] = useState("10");
  const { run, busy, error, hash } = useClubWrite();
  const ok = title.trim() !== "" && toBytes(title.trim()).length <= 140 && /^[1-9]\d{0,5}$/.test(seats);
  return (
    <form className="host-form" onSubmit={async (e) => { e.preventDefault(); if (await run("addPerk", [BigInt(clubId), BigInt(seats), title.trim()])) { setTitle(""); onDone(); } }}>
      <label htmlFor={`perk-${clubId}`}>New perk</label>
      <input id={`perk-${clubId}`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What members get" maxLength={140} />
      <label htmlFor={`seats-${clubId}`}>Seats</label>
      <input id={`seats-${clubId}`} inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} />
      <button type="submit" className="btn brass" disabled={!ok || !!busy}>Post perk</button>
      {busy && <p className="soft" role="status">{busy}</p>}
      {error && <p className="err" role="alert">{error}</p>}
      {hash && <p className="ok"><a href={basescan("tx", hash)} target="_blank" rel="noreferrer">Posted. See the transaction.</a></p>}
    </form>
  );
}

function OpenClub({ onDone }: { onDone: () => void }) {
  const [token, setToken] = useState<string>(OPENING[0].token);
  const [min, setMin] = useState("0.01");
  const [name, setName] = useState("");
  const { run, busy, error, hash } = useClubWrite();
  const ok = /^\d+(\.\d{1,8})?$/.test(min) && Number(min) > 0 && name.trim() !== "" && toBytes(name.trim()).length <= 64;
  return (
    <form className="panel host-form" onSubmit={async (e) => { e.preventDefault(); if (await run("createClub", [token, parseUnits(min, SHARE_DECIMALS), name.trim()])) { setName(""); onDone(); } }}>
      <h3>Open a new club</h3>
      <label htmlFor="club-stock">Stock</label>
      <select id="club-stock" value={token} onChange={(e) => setToken(e.target.value)}>
        {OPENING.map((c) => <option key={c.id} value={c.token}>{c.symbol}</option>)}
      </select>
      <label htmlFor="club-min">Minimum shares to join</label>
      <input id="club-min" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} />
      <label htmlFor="club-name">Club name</label>
      <input id="club-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name on the door" maxLength={64} />
      <button type="submit" className="btn brass" disabled={!ok || !!busy}>Open the club</button>
      {busy && <p className="soft" role="status">{busy}</p>}
      {error && <p className="err" role="alert">{error}</p>}
      {hash && <p className="ok"><a href={basescan("tx", hash)} target="_blank" rel="noreferrer">Opened. See the transaction.</a></p>}
    </form>
  );
}
