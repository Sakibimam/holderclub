import { notFound } from "next/navigation";
import { ClubTabs } from "@/components/ClubTabs";
import { RULES } from "@/lib/chain";
import { shares, usd, wholeShares } from "@/lib/format";
import { getClub, getStocks, valueOf } from "@/lib/read";

// Rendered on first visit, then cached for each page's revalidate window.
export const generateStaticParams = () => [];

export default async function ClubLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const club = await getClub((await params).id);
  if (!club) notFound();
  const { stocks } = await getStocks();
  const stock = stocks.find((s) => s.symbol === club.symbol)!;
  const o = club.open;
  return (
    <main className="room">
      <header className="club-head">
        <h1 className="nameplate big">{club.name}</h1>
        <dl className="stats">
          {o && o.members > 0 ? (
            <>
              <div><dt>Members</dt><dd>{o.members}</dd></div>
              <div><dt>Shares held together</dt><dd>{shares(o.shares)}</dd></div>
              <div><dt>Value at NAV</dt><dd>{usd(valueOf(stock, o.shares))}</dd></div>
            </>
          ) : (
            <>
              <div><dt>{club.symbol} NAV per share</dt><dd>{usd(stock.price)}</dd></div>
              <div><dt>Shares on Base</dt><dd>{wholeShares(stock.supplyShares)}</dd></div>
              <div><dt>Season before a seat</dt><dd>{RULES.seasonSeconds} s</dd></div>
            </>
          )}
          <div><dt>Door minimum</dt><dd>{shares(club.minShares)} {club.symbol}</dd></div>
        </dl>
      </header>
      <ClubTabs id={club.id} />
      {children}
    </main>
  );
}
