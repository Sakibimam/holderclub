"use client";
import Link from "next/link";
import { useState } from "react";
import { usePublicClient } from "wagmi";
import { isSpent, seatedIdentity } from "@/lib/action";
import { clubAbi } from "@/lib/abi";
import { basescan, HOLDERCLUB } from "@/lib/chain";
import { when } from "@/lib/format";
import { turnout } from "@/lib/poll";
import type { Poll } from "@/lib/read";
import { relay } from "@/lib/relay";
import { prove } from "@/lib/zk";
import { CopyLink } from "./CopyLink";
import { PollBars } from "./PollBars";
import { Steps } from "./Steps";
import { useSeat } from "./useSeat";

const STEPS = ["Checking this seat has not voted", "Proving in your browser that you are one of the members", "The relayer sends your vote to Base", "Counted"];

/** One poll: live tally for anyone, one anonymous vote for a seated member. */
export function PollCard({ poll, members, onVoted }: { poll: Poll; members: number; onVoted?: () => void }) {
  const client = usePublicClient()!;
  const { commitments, seat } = useSeat(poll.clubId);
  const [step, setStep] = useState(-1);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const open = Date.now() / 1000 < poll.closesAt;
  const busy = step >= 0 && step < STEPS.length - 1;
  const href = `/club/${poll.clubId}/poll/${poll.id}`;

  async function vote(option: number) {
    setError("");
    setSent("");
    try {
      setStep(0);
      const identity = seatedIdentity(poll.clubId, commitments!);
      const scope = await client.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "voteScope", args: [BigInt(poll.id)] });
      if (await isSpent(client, identity, scope)) throw new Error("This seat has already voted in this poll");
      setStep(1);
      const proof = await prove(identity, commitments!, BigInt(option), scope);
      setStep(2);
      setSent(await relay({ kind: "vote", pollId: poll.id, option, proof }));
      setStep(3);
      onVoted?.();
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
      setStep(-1);
    }
  }

  return (
    <article className="poll">
      <h3><Link href={href}>{poll.question}</Link></h3>
      <PollBars poll={poll} />
      <p className="poll-meta">
        <span>{turnout(poll, members)}</span>
        <span suppressHydrationWarning>{open ? "Closes" : "Closed"} {when(BigInt(poll.closesAt))}, one vote per member</span>
        <CopyLink path={href} />
      </p>
      {open && seat >= 0 && step !== 3 && (
        <div className="row" role="group" aria-label="Your anonymous vote">
          {poll.options.map((option, i) => (
            <button key={i} type="button" className="btn ink" disabled={busy} onClick={() => vote(i)}>{option}</button>
          ))}
        </div>
      )}
      {open && seat < 0 && <p className="poll-gate"><Link href={`/club/${poll.clubId}`}>Take a seat</Link> to vote. One vote per member, no wallet attached.</p>}
      <Steps labels={STEPS} step={step} />
      {error && <p className="err" role="alert">{error}</p>}
      {sent && <p className="ok"><a href={basescan("tx", sent)} target="_blank" rel="noreferrer">See your vote on Basescan. The sender is the relayer.</a></p>}
    </article>
  );
}
