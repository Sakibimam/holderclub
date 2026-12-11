import type { Metadata } from "next";
import Link from "next/link";
import { Door } from "@/components/Door";
import { DoorCheck } from "@/components/DoorCheck";
import { HOLDERCLUB } from "@/lib/chain";
import { getClubs, getStocks } from "@/lib/read";

export const revalidate = 15;
export const metadata: Metadata = { title: "Clubs", description: "Every holder club, with members, shares held, value at NAV and the door minimum, read from Base." };

export default async function Clubs() {
  const [{ block, stocks }, clubs] = await Promise.all([getStocks(), getClubs()]);
  return (
    <main className="room">
      <h1 className="room-title">The clubs</h1>
      <p className="lede">
        One club per stock. {HOLDERCLUB ? "Figures are read from the club contract, the tokens and Chainlink." : "Figures are read from the tokens and Chainlink."} Block {block.toLocaleString("en-US")}.
      </p>
      {clubs.length === 0 ? (
        <p className="empty-state">No club has been opened yet. <Link href="/host">Open the first one.</Link></p>
      ) : (
        <div className="doors">
          {clubs.map((c) => <Door key={c.id} club={c} stock={stocks.find((s) => s.symbol === c.symbol)!} />)}
        </div>
      )}
      <section className="split">
        <div>
          <h2>Which doors open for you?</h2>
          <p>Paste any Base address, or use the connected wallet. The page reads the balance from each token and nothing is sent.</p>
        </div>
        <DoorCheck />
      </section>
    </main>
  );
}
