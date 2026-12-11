import { getClub, getStocks } from "@/lib/read";
import { DoorCheck } from "./DoorCheck";
import { GetIn } from "./GetIn";

/** A club room before the club contract is published: what happens here, what it takes, and the live door check. */
export async function Closed({ id, title, children }: { id: number; title: string; children: React.ReactNode }) {
  const [club, { stocks }] = await Promise.all([getClub(String(id)), getStocks()]);
  const stock = stocks.find((s) => s.symbol === club!.symbol)!;
  return (
    <section className="split">
      <div>
        <h2>{title}</h2>
        {children}
      </div>
      <div className="stack">
        <DoorCheck />
        <GetIn symbol={club!.symbol} minShares={club!.minShares} price={stock.price} open={false} />
      </div>
    </section>
  );
}
