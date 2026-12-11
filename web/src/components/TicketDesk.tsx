"use client";
import { useState } from "react";
import { isHex, keccak256 } from "viem";
import { useAccount, usePublicClient, useReadContract, useSwitchChain, useWriteContract } from "wagmi";
import { base } from "wagmi/chains";
import { clubAbi } from "@/lib/abi";
import { DATA_SUFFIX, HOLDERCLUB } from "@/lib/chain";
import { useClubs } from "@/lib/hooks";

export function TicketDesk() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const secret = code.trim();
  const valid = isHex(secret) && secret.length === 66;
  const ticket = valid ? keccak256(secret) : undefined;
  const { address } = useAccount();
  const client = usePublicClient()!;
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const { data: clubs } = useClubs();
  const perkOf = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "ticketPerk", args: ticket && [ticket], query: { enabled: !!ticket } });
  const used = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "ticketRedeemed", args: ticket && [ticket], query: { enabled: !!ticket } });
  const perks = useReadContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks" });
  const perk = perkOf.data ? perks.data?.[Number(perkOf.data) - 1] : undefined;
  const club = perk ? clubs?.[Number(perk.clubId)] : undefined;
  const isHost = !!club && club.host === address;

  async function redeem() {
    setBusy(true);
    setError("");
    try {
      await switchChainAsync({ chainId: base.id });
      const hash = await writeContractAsync({
        address: HOLDERCLUB!, abi: clubAbi, functionName: "redeem", args: [secret as `0x${string}`], dataSuffix: DATA_SUFFIX, chainId: base.id,
      });
      await client.waitForTransactionReceipt({ hash });
      await used.refetch();
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
    }
    setBusy(false);
  }

  return (
    <main className="desk">
      <h1>The ticket desk</h1>
      <p>Paste a ticket. Base confirms a member claimed it, and says nothing about which member.</p>
      <input className="mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder="0x ticket code" />
      {code && !valid && <p className="err">A ticket is 0x followed by 64 characters.</p>}
      {perkOf.data === 0n && <p className="err">No member has claimed this ticket.</p>}
      {perk && club && (
        <article className={used.data ? "stub used" : "stub"}>
          <div>
            <h4>{perk.title}</h4>
            <p className="muted">{club.name}</p>
          </div>
          {used.data ? (
            <b className="stamp">Admitted</b>
          ) : isHost ? (
            <button className="btn brass" disabled={busy} onClick={redeem}>Admit once</button>
          ) : (
            <b className="ok">Valid. The host admits it.</b>
          )}
        </article>
      )}
      {error && <p className="err">{error}</p>}
    </main>
  );
}
