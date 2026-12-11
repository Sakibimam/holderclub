"use client";
import { stockOf } from "@/lib/chain";
import { Membership } from "./Membership";
import { useSeat } from "./useSeat";
import { WalletPicker } from "./WalletPicker";
import { useWallet } from "./useWallet";

export function SeatPanel({ clubId }: { clubId: number }) {
  const address = useWallet();
  const { club, commitments, seat, refresh, failed } = useSeat(clubId);
  if (failed) return <section className="panel"><h3>Your seat</h3><p className="err">Base did not answer. This panel reads again in a few seconds.</p></section>;
  if (!club || !commitments) return <section className="panel"><h3>Your seat</h3><p className="soft">Reading the club from Base</p></section>;
  if (seat >= 0 && !address) {
    return <section className="panel seated"><h3>Your seat</h3><p>This browser holds a seat. Write on the board or claim a perk. No wallet is needed.</p></section>;
  }
  return (
    <>
      <Membership clubId={clubId} club={club} symbol={stockOf(club.token)?.symbol ?? "stock"} wallet={address} commitments={commitments} onIdentity={refresh} />
      {!address && <WalletPicker className="btn brass wide" />}
    </>
  );
}
