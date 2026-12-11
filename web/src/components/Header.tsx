"use client";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { short } from "@/lib/format";

export function Header() {
  const { address } = useAccount();
  const { connectors, connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  return (
    <header className="top">
      <Link href="/" className="brand">
        <span className="seal" aria-hidden>H</span> Holder Club
      </Link>
      <nav>
        <Link href="/">Clubs</Link>
        <Link href="/ticket">Tickets</Link>
      </nav>
      {address ? (
        <button className="btn ghost mono" onClick={() => disconnect()} title="Disconnect">{short(address)} · disconnect</button>
      ) : (
        <span className="connect">
          {connectors.map((c) => (
            <button key={c.uid} className="btn ghost" disabled={isPending} onClick={() => connect({ connector: c })}>
              {c.id === "injected" ? "Browser wallet" : c.name}
            </button>
          ))}
        </span>
      )}
    </header>
  );
}
