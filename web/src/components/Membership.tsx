"use client";
import { useEffect, useRef, useState } from "react";
import { useBlock, useReadContract, useSwitchChain, useWriteContract, usePublicClient } from "wagmi";
import { base } from "wagmi/chains";
import { clubAbi, shareAbi } from "@/lib/abi";
import { DATA_SUFFIX, HOLDERCLUB } from "@/lib/chain";
import { shares } from "@/lib/format";
import { identityFor, restoreIdentity } from "@/lib/identity";
import { relay } from "@/lib/relay";

const SEASON = 60;

type Props = {
  clubId: number;
  club: { token: `0x${string}`; minShares: bigint };
  symbol: string;
  wallet?: `0x${string}`;
  commitments: readonly bigint[];
  onIdentity: () => void;
};

export function Membership({ clubId, club, symbol, wallet, commitments, onIdentity }: Props) {
  const client = usePublicClient()!;
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [backup, setBackup] = useState("");
  const tried = useRef(0);

  const balance = useReadContract({
    address: club.token, abi: shareAbi, functionName: "balanceOfUI", args: wallet && [wallet], query: { enabled: !!wallet, refetchInterval: 6_000 },
  });
  const member = useReadContract({
    address: HOLDERCLUB, abi: clubAbi, functionName: "memberOf", args: wallet && [BigInt(clubId), wallet], query: { enabled: !!wallet, refetchInterval: 4_000 },
  });
  const [bound, , joinedAt, leaf] = member.data ?? [0n, 0n, 0n, 0n];
  const waiting = joinedAt > 0n && leaf === 0n;
  // The season is measured on chain time, which is what the contract checks.
  const block = useBlock({ query: { enabled: waiting, refetchInterval: 2_000 } });
  const now = block.data ? Number(block.data.timestamp) : 0;
  const left = waiting && now ? Math.max(0, Number(joinedAt) + SEASON - now) : SEASON;

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(label);
    setError("");
    try {
      await fn();
      await member.refetch();
      onIdentity();
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
    }
    setBusy("");
  }

  const activate = () => run("The relayer is seating you", () => relay({ kind: "activate", clubId, wallet }));

  // The seasoning minute ends and the relayer seats the member, with nothing else to sign.
  useEffect(() => {
    if (!waiting || now === 0 || left > 0 || tried.current === Number(joinedAt)) return;
    tried.current = Number(joinedAt);
    void activate();
  });

  const join = () =>
    run("Confirm in your wallet", async () => {
      const identity = identityFor(clubId, wallet!);
      await switchChainAsync({ chainId: base.id });
      const hash = await writeContractAsync({
        address: HOLDERCLUB!, abi: clubAbi, functionName: "join", args: [BigInt(clubId), identity.commitment], dataSuffix: DATA_SUFFIX, chainId: base.id,
      });
      setBusy("Waiting for Base");
      const receipt = await client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("The join transaction reverted");
    });

  let body;
  if (!wallet) {
    body = <p>Connect the wallet that holds {symbol} to get a seat. It signs once, then you disconnect it.</p>;
  } else if (balance.data === undefined || !member.data) {
    body = <p className="soft">Reading your shares from the token</p>;
  } else if (leaf > 0n) {
    const identity = identityFor(clubId, wallet);
    body = commitments.includes(identity.commitment) && identity.commitment === bound ? (
      <>
        <p className="ok">You are seated. Disconnect this wallet: the board and the perks need only this browser.</p>
        <details>
          <summary>Back up your anonymous key</summary>
          <code className="key">{identity.export()}</code>
        </details>
      </>
    ) : (
      <Restore value={backup} onChange={setBackup} onSave={() => run("Restoring", async () => restoreIdentity(clubId, wallet, backup))} />
    );
  } else if (balance.data < club.minShares) {
    body = <p>This wallet holds {shares(balance.data)} {symbol} shares. The door asks for {shares(club.minShares)}.</p>;
  } else if (waiting) {
    body = (
      <>
        <p>
          Your key is at the door. {left > 0 ? <>Shares season for <b className="mono">{left}s</b> so that borrowed ones never count.</> : "Seating you now."}
        </p>
        {left === 0 && <button className="btn" disabled={!!busy} onClick={activate}>Take my seat</button>}
      </>
    );
  } else {
    body = (
      <>
        <p>This wallet holds <b>{shares(balance.data)}</b> {symbol} shares. One transaction hands the club an anonymous key.</p>
        {bound !== 0n && bound !== identityFor(clubId, wallet).commitment ? (
          <Restore value={backup} onChange={setBackup} onSave={() => run("Restoring", async () => restoreIdentity(clubId, wallet, backup))} />
        ) : (
          <button className="btn brass wide" disabled={!!busy} onClick={join}>Join the club</button>
        )}
      </>
    );
  }

  return (
    <section className="panel">
      <h3>Your seat</h3>
      {body}
      {busy && <p className="soft" role="status">{busy}</p>}
      {error && <p className="err" role="alert">{error}</p>}
    </section>
  );
}

function Restore({ value, onChange, onSave }: { value: string; onChange: (v: string) => void; onSave: () => void }) {
  return (
    <>
      <p>This wallet has a seat under a key from another browser. Paste your backup key.</p>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Backup key" aria-label="Backup key" />
      <button className="btn" onClick={onSave}>Restore my seat</button>
    </>
  );
}
