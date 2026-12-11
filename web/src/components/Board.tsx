"use client";
import { useState } from "react";
import { keccak256, toBytes } from "viem";
import { usePublicClient, useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { HOLDERCLUB } from "@/lib/chain";
import { when } from "@/lib/format";
import { isSpent, seatedIdentity } from "@/lib/action";
import { relay } from "@/lib/relay";
import { prove } from "@/lib/zk";

const PER_DAY = 3;
const MAX_BYTES = 500;

export function Board({ clubId, commitments, seated }: { clubId: number; commitments: readonly bigint[]; seated: boolean }) {
  const client = usePublicClient()!;
  const posts = useReadContract({
    address: HOLDERCLUB, abi: clubAbi, functionName: "latestPosts", args: [BigInt(clubId), 50n], query: { refetchInterval: 5_000 },
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const bytes = toBytes(text).length;

  async function post() {
    setError("");
    setSent("");
    try {
      setBusy("Finding a free note slot…");
      const identity = seatedIdentity(clubId, commitments);
      const day = (await client.getBlock()).timestamp / 86_400n;
      for (let slot = 0; slot < PER_DAY; slot++) {
        const scope = await client.readContract({
          address: HOLDERCLUB!, abi: clubAbi, functionName: "postScope", args: [BigInt(clubId), day, BigInt(slot)],
        });
        if (await isSpent(client, identity, scope)) continue;
        setBusy("Proving in your browser that you are one of the members…");
        const proof = await prove(identity, commitments, BigInt(keccak256(toBytes(text))), scope);
        setBusy("The relayer is pinning your note on Base…");
        const hash = await relay({ kind: "post", clubId, slot, text, proof });
        setSent(hash);
        setText("");
        await posts.refetch();
        setBusy("");
        return;
      }
      throw new Error(`You have pinned your ${PER_DAY} notes for today`);
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
    }
    setBusy("");
  }

  return (
    <section className="board">
      <h3>The board</h3>
      <div className="composer">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={seated ? "Say something only a holder would. Signed as: one of the members." : "Members write here. Take a seat first."}
          disabled={!seated || !!busy}
          rows={3}
        />
        <div className="row">
          <span className="muted mono">{bytes}/{MAX_BYTES}</span>
          <button className="btn brass" disabled={!seated || !!busy || bytes === 0 || bytes > MAX_BYTES} onClick={post}>
            Pin anonymously
          </button>
        </div>
        {busy && <p className="muted">{busy}</p>}
        {error && <p className="err">{error}</p>}
        {sent && (
          <p className="ok">
            Pinned. <a href={`https://basescan.org/tx/${sent}`} target="_blank" rel="noreferrer">See the transaction: the sender is the relayer.</a>
          </p>
        )}
      </div>
      {posts.data?.length === 0 && <p className="muted">The cork is bare.</p>}
      <ul className="notes">
        {[...(posts.data ?? [])].reverse().map((p, i) => (
          <li key={`${p.at}-${i}`} className="note">
            <p>{p.text}</p>
            <footer>one of the members · {when(p.at)}</footer>
          </li>
        ))}
      </ul>
    </section>
  );
}
