"use client";
import { useState } from "react";
import { encodeAbiParameters, keccak256, toBytes } from "viem";
import { usePublicClient } from "wagmi";
import { isSpent, seatedIdentity } from "@/lib/action";
import { clubAbi } from "@/lib/abi";
import { basescan, HOLDERCLUB, RULES } from "@/lib/chain";
import { relay } from "@/lib/relay";
import { useClubWrite } from "@/lib/write";
import { prove } from "@/lib/zk";
import { useSeat } from "./useSeat";

/** Opens a poll: the host signs it, a member proves it and the relayer sends it (one a day). */
export function PollForm({ clubId, as, onDone }: { clubId: number; as: "host" | "member"; onDone: () => void }) {
  const client = usePublicClient()!;
  const { commitments } = useSeat(clubId);
  const host = useClubWrite();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("Hold, Add, Trim");
  const [days, setDays] = useState("7");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const list = options.split(",").map((o) => o.trim()).filter(Boolean);
  const ok =
    question.trim() !== "" && toBytes(question.trim()).length <= RULES.maxQuestionBytes && list.length >= 2 && list.length <= 4 &&
    list.every((o) => toBytes(o).length <= RULES.maxOptionBytes) && /^([1-9]|[1-8]\d|90)$/.test(days);

  async function open(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSent("");
    try {
      const block = await client.getBlock();
      const closesAt = block.timestamp + BigInt(days) * 86_400n;
      if (as === "host") {
        if (!(await host.run("openPoll", [BigInt(clubId), question.trim(), list, closesAt]))) return;
      } else {
        setStatus("Proving in your browser that you are one of the members");
        const identity = seatedIdentity(clubId, commitments!);
        const scope = await client.readContract({
          address: HOLDERCLUB!, abi: clubAbi, functionName: "proposalScope", args: [BigInt(clubId), block.timestamp / 86_400n],
        });
        if (await isSpent(client, identity, scope)) throw new Error("This seat has already opened a poll today");
        const message = BigInt(keccak256(encodeAbiParameters(
          [{ type: "string" }, { type: "string[]" }, { type: "uint64" }], [question.trim(), list, closesAt],
        )));
        const proof = await prove(identity, commitments!, message, scope);
        setStatus("The relayer opens your poll on Base");
        setSent(await relay({ kind: "propose", clubId, question: question.trim(), options: list, closesAt, proof }));
      }
      setQuestion("");
      setStatus("");
      onDone();
    } catch (err) {
      setError((err as Error).message.split("\n")[0]);
      setStatus("");
    }
  }

  const tx = as === "host" ? host.hash : sent;
  const busy = status || host.busy;
  const id = `poll-${as}-${clubId}`;
  return (
    <form className="panel host-form" onSubmit={open}>
      <h3>{as === "host" ? "Ask your holders" : "Ask the other members"}</h3>
      <label htmlFor={id}>Question</label>
      <input id={id} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={RULES.maxQuestionBytes} placeholder="What do you want to know?" />
      <label htmlFor={`${id}-options`}>Two to four answers, separated by commas</label>
      <input id={`${id}-options`} value={options} onChange={(e) => setOptions(e.target.value)} />
      <label htmlFor={`${id}-days`}>Days open</label>
      <input id={`${id}-days`} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
      <button type="submit" className="btn brass" disabled={!ok || !!busy}>Open the poll</button>
      {busy && <p className="soft" role="status">{busy}</p>}
      {(error || host.error) && <p className="err" role="alert">{error || host.error}</p>}
      {tx && <p className="ok"><a href={basescan("tx", tx)} target="_blank" rel="noreferrer">Opened. See the transaction.</a></p>}
    </form>
  );
}
