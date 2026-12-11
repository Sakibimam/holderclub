import Link from "next/link";
import { OPENING, POLL_DAYS } from "@/lib/chain";
import { turnout } from "@/lib/poll";
import { PollBars } from "./PollBars";

/** A club's first poll before the doors open: the real question the deploy script asks, at zero. */
export function OpeningPoll({ clubId, nameplate }: { clubId: number; nameplate?: boolean }) {
  const club = OPENING[clubId];
  const poll = { id: 0, clubId, ...club.poll, votes: club.poll.options.map(() => 0), voted: 0, closesAt: 0 };
  return (
    <article className="poll">
      {nameplate && <span className="nameplate">{club.symbol}</span>}
      <h3><Link href={`/club/${clubId}/polls`}>{poll.question}</Link></h3>
      <PollBars poll={poll} />
      <p className="poll-meta">
        <span>{turnout(poll, 0)}</span>
        <span>Voting runs {POLL_DAYS} days from the moment the doors open, one vote per member</span>
      </p>
    </article>
  );
}
