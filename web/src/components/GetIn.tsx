import { shares, usd } from "@/lib/format";
import { RULES } from "@/lib/chain";

/** Exactly what a holder needs to get through this door. */
export function GetIn({ symbol, minShares, price, open }: { symbol: string; minShares: bigint; price: number; open: boolean }) {
  return (
    <section className="panel getin">
      <h3>What you need to get in</h3>
      <ul>
        <li><b>{shares(minShares)} {symbol} on Base</b> <span>About {usd((Number(minShares) / 1e8) * price)} at the Chainlink NAV, in a wallet you control.</span></li>
        <li><b>A little ETH on Base</b> <span>Gas for the one transaction your wallet signs. The relayer pays for everything after it.</span></li>
        <li><b>{RULES.seasonSeconds} seconds</b> <span>Your shares season, the relayer seats your key, and you disconnect.</span></li>
        <li><b>A place outside the United States</b> <span>Coinbase tokenized stocks are for eligible persons elsewhere.</span></li>
      </ul>
      {!open && <p className="soft">Seats open when the club contract is published on Base.</p>}
    </section>
  );
}
