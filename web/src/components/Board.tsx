"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle, CircleDashed, CircleNotch, PushPin } from "@phosphor-icons/react";
import { keccak256, toBytes } from "viem";
import { usePublicClient, useReadContract } from "wagmi";
import { clubAbi } from "@/lib/abi";
import { basescan, HOLDERCLUB, RULES } from "@/lib/chain";
import { isSpent, seatedIdentity } from "@/lib/action";
import { relay } from "@/lib/relay";
import { prove } from "@/lib/zk";
import { Note } from "./Note";
import { useSeat } from "./useSeat";

const STEPS = [
  "Finding a free note slot for today",
  "Proving in your browser that you are one of the members",
  "The relayer sends it to Base",
  "Pinned to the cork",
];

export function Board({ clubId, initial }: { clubId: number; initial: { n: number; at: bigint; text: string }[] }) {
  const client = usePublicClient()!;
  const { commitments, seat } = useSeat(clubId);
  const posts = useReadContract({
    address: HOLDERCLUB, abi: clubAbi, functionName: "latestPosts", args: [BigInt(clubId), 4294967295n], query: { refetchInterval: 5_000 },
  });
  const notes = posts.data ? posts.data.map((p, n) => ({ n, at: p.at, text: p.text })).reverse() : initial;
  const [text, setText] = useState("");
  const [step, setStep] = useState(-1);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const seated = seat >= 0;
  const busy = step >= 0 && step < 3;
  const bytes = toBytes(text).length;

  async function post(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSent("");
    try {
      setStep(0);
      const identity = seatedIdentity(clubId, commitments!);
      const day = (await client.getBlock()).timestamp / 86_400n;
      for (let slot = 0; slot < RULES.notesPerDay; slot++) {
        const scope = await client.readContract({
          address: HOLDERCLUB!, abi: clubAbi, functionName: "postScope", args: [BigInt(clubId), day, BigInt(slot)],
        });
        if (await isSpent(client, identity, scope)) continue;
        setStep(1);
        const proof = await prove(identity, commitments!, BigInt(keccak256(toBytes(text))), scope);
        setStep(2);
        const hash = await relay({ kind: "post", clubId, slot, text, proof });
        setSent(hash);
        setText("");
        await posts.refetch();
        setStep(3);
        return;
      }
      throw new Error(`You have pinned your ${RULES.notesPerDay} notes for today`);
    } catch (err) {
      setError((err as Error).message.split("\n")[0]);
      setStep(-1);
    }
  }

  return (
    <section className="board">
      <form className="composer" onSubmit={post}>
        <label htmlFor="note">Pin a note</label>
        <textarea
          id="note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={seated ? "Say something only a holder would. It is signed one of the members." : "Members write here. Take a seat first."}
          disabled={!seated || busy}
          rows={3}
        />
        <div className="composer-row">
          <span className={bytes > RULES.maxNoteBytes ? "err" : "soft"}>{bytes} of {RULES.maxNoteBytes}</span>
          {seated ? (
            <button type="submit" className="btn brass" disabled={busy || bytes === 0 || bytes > RULES.maxNoteBytes}>
              <PushPin size={18} weight="fill" aria-hidden /> Pin anonymously
            </button>
          ) : (
            <Link className="btn brass" href={`/club/${clubId}`}>Take a seat</Link>
          )}
        </div>
        {step >= 0 && (
          <ol className="steps" aria-live="polite">
            {STEPS.map((label, i) => (
              <li key={label} data-state={i < step || step === 3 ? "done" : i === step ? "now" : "next"}>
                {i < step || step === 3 ? <CheckCircle size={18} weight="fill" aria-hidden /> : i === step ? <CircleNotch size={18} className="spin" aria-hidden /> : <CircleDashed size={18} aria-hidden />}
                {label}
              </li>
            ))}
          </ol>
        )}
        {error && <p className="err" role="alert">{error}</p>}
        {sent && (
          <p className="ok">
            <a href={basescan("tx", sent)} target="_blank" rel="noreferrer">See the transaction on Basescan. The sender is the relayer.</a>
          </p>
        )}
      </form>
      {posts.isError && notes.length === 0 && <p className="err">Base did not answer. The board reads again in a few seconds.</p>}
      {!posts.isError && notes.length === 0 && <p className="empty-state">The cork is bare. The first note is yours to pin.</p>}
      <ul className="notes">{notes.slice(0, 60).map((p) => <Note key={p.n} clubId={clubId} {...p} />)}</ul>
    </section>
  );
}
