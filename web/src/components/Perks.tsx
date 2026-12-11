"use client";
import { useEffect, useState } from "react";
import { keccak256, toHex } from "viem";
import { usePublicClient, useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { HOLDERCLUB } from "@/lib/chain";
import { short } from "@/lib/format";
import { isSpent, seatedIdentity } from "@/lib/action";
import { relay } from "@/lib/relay";
import { prove } from "@/lib/zk";

const ticketsKey = `holderclub:${HOLDERCLUB}:tickets`;
const loadTickets = (): Record<string, string> => JSON.parse(localStorage.getItem(ticketsKey) ?? "{}");

type Props = { clubId: number; host: string; commitments: readonly bigint[]; seated: boolean };

export function Perks({ clubId, host, commitments, seated }: Props) {
  const client = usePublicClient()!;
  const perks = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks", query: { refetchInterval: 6_000 } });
  const [tickets, setTickets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => setTickets(loadTickets()), []);

  async function claim(perkId: number) {
    setError("");
    try {
      const identity = seatedIdentity(clubId, commitments);
      const scope = await client.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "claimScope", args: [BigInt(perkId)] });
      if (await isSpent(client, identity, scope)) throw new Error("This seat has already claimed this perk");
      setBusy("Proving in your browser that you are one of the members…");
      const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const ticket = keccak256(secret);
      const proof = await prove(identity, commitments, BigInt(ticket), scope);
      // Kept before sending, so a ticket that lands on chain is never lost to a closed tab.
      const next = { ...loadTickets(), [perkId]: secret };
      localStorage.setItem(ticketsKey, JSON.stringify(next));
      setBusy("The relayer is stamping your ticket on Base…");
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
    <section className="card">
      <h3>Member perks</h3>
      <p className="muted">Hosted by <span className="mono">{short(host)}</span>. One claim per seat, one entry per ticket.</p>
      {mine.length === 0 && <p className="muted">The host has not posted a perk here.</p>}
      {mine.map((p) => (
        <article key={p.id} className="stub">
          <div>
            <h4>{p.title}</h4>
            <p className="mono muted">{String(p.supply - p.claimed)} of {String(p.supply)} left</p>
          </div>
          {tickets[p.id] ? (
            <div className="ticket-code">
              <span>Your ticket. Show it to the host.</span>
              <code>{tickets[p.id]}</code>
            </div>
          ) : (
            <button className="btn" disabled={!seated || !!busy || p.claimed >= p.supply} onClick={() => claim(p.id)}>Claim</button>
          )}
        </article>
      ))}
      {busy && <p className="muted">{busy}</p>}
      {error && <p className="err">{error}</p>}
    </section>
  );
}
