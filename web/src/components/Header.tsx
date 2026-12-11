"use client";
import Link from "next/link";
import { useAccount, useDisconnect } from "wagmi";
import { short } from "@/lib/format";
import { WalletPicker } from "./WalletPicker";

export function Header() {
  const { address } = useAccount();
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
          <WalletPicker className="btn ghost" />
        </span>
      )}
    </header>
  );
}
