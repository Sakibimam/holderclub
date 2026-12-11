"use client";
import { useEffect, useState } from "react";
import { keccak256, toHex } from "viem";
import { usePublicClient, useReadContract } from "wagmi";
import Link from "next/link";
import { clubAbi } from "@/lib/abi";
import { basescan, HOLDERCLUB } from "@/lib/chain";
import { short } from "@/lib/format";
import { isSpent, seatedIdentity } from "@/lib/action";
import { relay } from "@/lib/relay";
import { prove } from "@/lib/zk";
import { useSeat } from "./useSeat";

const ticketsKey = `holderclub:${HOLDERCLUB}:tickets`;
const loadTickets = (): Record<string, string> => JSON.parse(localStorage.getItem(ticketsKey) ?? "{}");

export function Perks({ clubId, host }: { clubId: number; host: string }) {
  const { commitments, seat } = useSeat(clubId);
  const seated = seat >= 0;
  const client = usePublicClient()!;
  const perks = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks", query: { refetchInterval: 6_000 } });
  const [tickets, setTickets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => setTickets(loadTickets()), []);

  async function claim(perkId: number) {
    setError("");
    try {
      const identity = seatedIdentity(clubId, commitments!);
      const scope = await client.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "claimScope", args: [BigInt(perkId)] });
      if (await isSpent(client, identity, scope)) throw new Error("This seat has already claimed this perk");
      setBusy("Proving in your browser that you are one of the members");
      const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const ticket = keccak256(secret);
      const proof = await prove(identity, commitments!, BigInt(ticket), scope);
      // Kept before sending, so a ticket that lands on chain is never lost to a closed tab.
      const next = { ...loadTickets(), [perkId]: secret };
      localStorage.setItem(ticketsKey, JSON.stringify(next));
      setBusy("The relayer is stamping your ticket on Base");
      await relay({ kind: "claim", perkId, ticket, proof });
      setTickets(next);
      await perks.refetch();
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
    }
    setBusy("");
  }

  const mine = (perks.data ?? []).map((p, id) => ({ ...p, id })).filter((p) => p.clubId === BigInt(clubId));
  return (
    <section className="desk">
      <h2>The perks desk</h2>
      <p className="soft">Hosted by <a href={basescan("address", host)} target="_blank" rel="noreferrer">{short(host)}</a>. One claim per seat, one entry per ticket.</p>
      {!seated && <p className="soft">Claiming needs a seat. <Link href={`/club/${clubId}`}>Take one at the door.</Link></p>}
      {!perks.data && !perks.isError && <p className="soft">Reading the perks from Base</p>}
      {perks.isError && <p className="err">Base did not answer. The desk reads again in a few seconds.</p>}
      {perks.data && mine.length === 0 && <p className="empty-state">The host has not posted a perk here yet.</p>}
      {mine.map((p) => (
        <article key={p.id} className="stub">
          <div>
            <h3>{p.title}</h3>
            <p className="soft">{String(p.supply - p.claimed)} of {String(p.supply)} seats left</p>
          </div>
          {tickets[p.id] ? (
            <div className="ticket-code">
              <span>Your ticket. Show it to the host.</span>
              <code>{tickets[p.id]}</code>
            </div>
          ) : (
            <button type="button" className="btn ink" disabled={!seated || !!busy || p.claimed >= p.supply} onClick={() => claim(p.id)}>{p.claimed >= p.supply ? "All claimed" : "Claim a seat"}</button>
          )}
        </article>
      ))}
      {busy && <p className="soft" role="status">{busy}</p>}
      {error && <p className="err" role="alert">{error}</p>}
    </section>
  );
}
