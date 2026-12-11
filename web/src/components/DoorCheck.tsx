"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle, LockKey } from "@phosphor-icons/react";
import { isAddress } from "viem";
import { useReadContracts } from "wagmi";
import { shareAbi } from "@/lib/abi";
import { OPENING } from "@/lib/chain";
import { shares, short } from "@/lib/format";
import { useWallet } from "./useWallet";

/** Reads balanceOfUI for one address against each door minimum. Read only: nothing is signed or stored. */
export function DoorCheck() {
  const address = useWallet();
  const [typed, setTyped] = useState("");
  const [asked, setAsked] = useState<`0x${string}`>();
  const [invalid, setInvalid] = useState(false);
  const who = asked ?? address;
  const balances = useReadContracts({
    allowFailure: false,
    contracts: OPENING.map((c) => ({ address: c.token, abi: shareAbi, functionName: "balanceOfUI", args: [who!] }) as const),
    query: { enabled: !!who },
  });

  function check(e: React.FormEvent) {
    e.preventDefault();
    const value = typed.trim();
    if (!value && address) return setAsked(undefined);
    setInvalid(!isAddress(value));
    if (isAddress(value)) setAsked(value);
  }

  return (
    <form className="pass" onSubmit={check}>
      <label htmlFor="door-address">Check an address at the door</label>
      <div className="pass-row">
        <input
          id="door-address"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="0x address on Base"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={invalid}
        />
        <button type="submit" className="btn ink">Check</button>
      </div>
      <div aria-live="polite">
        {invalid && <p className="err">That is not a Base address. It starts with 0x and has 42 characters.</p>}
        {!invalid && !who && <p className="pass-hint">The tokens answer for TSLAc, NVDAc and AAPLc. Nothing is signed.</p>}
        {!invalid && who && balances.isPending && <p className="pass-hint">Reading the three tokens for {short(who)}</p>}
        {!invalid && who && balances.isError && <p className="err">Base did not answer. Press Check again.</p>}
        {!invalid && who && balances.data && (
          <ul className="pass-doors">
            {OPENING.map((c, i) => {
              const opens = balances.data[i] >= c.minShares;
              return (
                <li key={c.id} data-open={opens}>
                  {opens ? <CheckCircle size={22} weight="fill" aria-hidden /> : <LockKey size={22} aria-hidden />}
                  <Link href={`/club/${c.id}`}>{c.symbol}</Link>
                  <span>{shares(balances.data[i])} shares</span>
                  <b>{opens ? "Door opens" : `Needs ${shares(c.minShares)}`}</b>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </form>
  );
}
