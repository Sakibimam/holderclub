import Link from "next/link";
import { basescan, HOLDERCLUB, SEMAPHORE } from "@/lib/chain";

export function Foot({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="foot">
      <p>Membership grants club benefits, not voting rights. For eligible persons outside the United States.</p>
      <nav aria-label="Footer">
        <Link href="/clubs">Clubs</Link>
        <Link href="/how-it-works">How it works</Link>
        <Link href="/ticket">Ticket desk</Link>
        <Link href="/host">Host</Link>
        <a href={basescan("address", HOLDERCLUB ?? SEMAPHORE)} target="_blank" rel="noreferrer">
          {HOLDERCLUB ? "Club contract" : "Semaphore contract"}
        </a>
        <a href="https://github.com/Sakibimam/holderclub" target="_blank" rel="noreferrer">Source</a>
      </nav>
      {children}
    </footer>
  );
}
