"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, DoorOpen, Key, Ticket, UsersThree } from "@phosphor-icons/react";
import { useBlockNumber, useDisconnect } from "wagmi";
import { base } from "wagmi/chains";
import { short } from "@/lib/format";
import { WalletPicker } from "./WalletPicker";
import { useWallet } from "./useWallet";

const ROOMS = [
  { href: "/clubs", label: "Clubs", match: /^\/club/, Icon: UsersThree },
  { href: "/ticket", label: "Ticket desk", match: /^\/ticket/, Icon: Ticket },
  { href: "/host", label: "Host", match: /^\/host/, Icon: Key },
  { href: "/how-it-works", label: "How it works", match: /^\/how-it-works/, Icon: BookOpenText },
];

export function Wordmark() {
  return (
    <Link href="/" className="wordmark">
      <DoorOpen size={24} weight="fill" aria-hidden /> Holder Club
    </Link>
  );
}

function Rooms({ className }: { className: string }) {
  const path = usePathname();
  return (
    <nav className={className} aria-label="Rooms">
      {ROOMS.map(({ href, label, match, Icon }) => (
        <Link key={href} href={href} aria-current={match.test(path) ? "page" : undefined}>
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function Chain() {
  const { data } = useBlockNumber({ chainId: base.id, query: { refetchInterval: 12_000 } });
  return (
    <span className="chip" title="Latest block read from Base mainnet">
      <i data-live={data ? "" : undefined} aria-hidden /> Base <b>{data ? data.toLocaleString("en-US") : "connecting"}</b>
    </span>
  );
}

function Wallet() {
  const address = useWallet();
  const { disconnect } = useDisconnect();
  if (!address) return <WalletPicker className="btn quiet" />;
  return (
    <button type="button" className="btn quiet" onClick={() => disconnect()} title="Disconnect wallet">
      {short(address)} <span className="hide-s">Disconnect</span>
    </button>
  );
}

export function AppHeader() {
  return (
    <>
      <header className="bar">
        <Wordmark />
        <Rooms className="rooms" />
        <div className="bar-end">
          <Chain />
          <Wallet />
        </div>
      </header>
      <Rooms className="tabbar" />
    </>
  );
}
