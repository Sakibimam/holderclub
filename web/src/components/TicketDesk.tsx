"use client";
import Link from "next/link";
import { useState } from "react";
import { isHex, keccak256 } from "viem";
import { useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { HOLDERCLUB } from "@/lib/chain";
import { useClubs } from "@/lib/hooks";
import { useClubWrite } from "@/lib/write";
import { WalletPicker } from "./WalletPicker";
import { useWallet } from "./useWallet";

export function TicketDesk() {
  const [code, setCode] = useState("");
  const secret = code.trim();
  const valid = isHex(secret) && secret.length === 66;
  const ticket = valid ? keccak256(secret) : undefined;
  const address = useWallet();
  const { data: clubs } = useClubs();
  const read = { address: HOLDERCLUB, abi: clubAbi, args: ticket ? ([ticket] as const) : undefined, query: { enabled: !!ticket && !!HOLDERCLUB } } as const;
  const perkOf = useReadContract({ ...read, functionName: "ticketPerk" });
  const used = useReadContract({ ...read, functionName: "ticketRedeemed" });
  const perks = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks", query: { enabled: !!HOLDERCLUB } });
  const { run, busy, error } = useClubWrite();
  const perk = perkOf.data ? perks.data?.[Number(perkOf.data) - 1] : undefined;
  const club = perk ? clubs?.[Number(perk.clubId)] : undefined;
  const isHost = !!club && club.host === address;

  return (
    <main className="room narrow">
      <h1 className="room-title">The ticket desk</h1>
      <p className="lede">A member hands over a ticket code. Base confirms a member claimed it and says nothing about which one.</p>
      <label htmlFor="code">Ticket code</label>
      <input id="code" className="code-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="0x followed by 64 characters" autoComplete="off" spellCheck={false} />
      <div aria-live="polite">
        {code && !valid && <p className="err">A ticket is 0x followed by 64 characters.</p>}
        {valid && !HOLDERCLUB && <p className="soft">Tickets are checked against the club contract on Base. The desk opens with the clubs.</p>}
        {valid && HOLDERCLUB && perkOf.isPending && <p className="soft">Looking the ticket up on Base</p>}
        {valid && perkOf.isError && <p className="err">Base did not answer. Paste the code again.</p>}
        {perkOf.data === 0n && <p className="err">No member has claimed this ticket.</p>}
        {perk && club && (
          <article className="stub">
            <h3>{perk.title}</h3>
            <p>{club.name}</p>
            {used.data ? (
              <b className="stamp">Admitted</b>
            ) : isHost ? (
              <button type="button" className="btn ink" disabled={!!busy} onClick={async () => { if (await run("redeem", [secret])) await used.refetch(); }}>Admit once</button>
            ) : (
              <b>Valid. The host of this club admits it.</b>
            )}
          </article>
        )}
        {busy && <p className="soft">{busy}</p>}
        {error && <p className="err" role="alert">{error}</p>}
      </div>
      <section className="aside-note">
        <h2>Admitting at the door</h2>
        <p>Connect the wallet that hosts the club. A valid ticket shows an Admit button, and each ticket passes once.</p>
        <div className="row">
          {!address && <WalletPicker className="btn quiet" />}
          <Link className="btn quiet" href="/host">Open the host desk</Link>
        </div>
      </section>
    </main>
  );
}
