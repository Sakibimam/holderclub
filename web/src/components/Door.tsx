import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { OPENING } from "@/lib/chain";
import { headline, turnout } from "@/lib/poll";
import { bigUsd, shares, usd, wholeShares } from "@/lib/format";
import { type Club, type Stock, valueOf } from "@/lib/read";

/** One club's front door: nameplate, live figures from Base, the latest note pinned to it. */
export function Door({ club, stock }: { club: Club; stock: Stock }) {
  const o = club.open;
  const poll = o?.polls[0];
  const note = o?.notes[0];
  return (
    <Link href={`/club/${club.id}`} className="door">
      <span className="nameplate">{club.symbol}</span>
      {club.name !== `${club.symbol} Holders Club` && <b className="door-name">{club.name}</b>}
      <dl>
        {o && o.members > 0 ? (
          <>
            <div><dt>Members</dt><dd>{o.members}</dd></div>
            <div><dt>Shares held together</dt><dd>{shares(o.shares)}</dd></div>
            <div><dt>Their value at NAV</dt><dd>{usd(valueOf(stock, o.shares))}</dd></div>
          </>
        ) : (
          <>
            <div><dt>NAV per share</dt><dd>{usd(stock.price)}</dd></div>
            <div><dt>Shares on Base</dt><dd>{wholeShares(stock.supplyShares)}</dd></div>
            <div><dt>Their value</dt><dd>{bigUsd(valueOf(stock, stock.supplyShares))}</dd></div>
          </>
        )}
        <div><dt>To get in</dt><dd>{shares(club.minShares)} share, {usd(valueOf(stock, club.minShares))}</dd></div>
      </dl>
      {poll && o ? (
        <p className="door-note">
          {headline(poll, club.symbol)}
          <span>{turnout(poll, o.members)}</span>
        </p>
      ) : note ? (
        <p className="door-note">
          {note.text}
          <span>one of the members</span>
        </p>
      ) : o ? (
        <p className="door-note empty">The cork is bare. The first note is yours to pin.</p>
      ) : (
        <p className="door-note">
          {OPENING[club.id].poll.question}
          <span>The first poll when the doors open</span>
        </p>
      )}
      <span className="door-go">Step inside <ArrowRight size={18} aria-hidden /></span>
    </Link>
  );
}
