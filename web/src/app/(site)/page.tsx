import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { Wordmark } from "@/components/Chrome";
import { Door } from "@/components/Door";
import { DoorCheck } from "@/components/DoorCheck";
import { Foot } from "@/components/Foot";
import { Note } from "@/components/Note";
import { PollBars } from "@/components/PollBars";
import { Story } from "@/components/Story";
import { basescan, HOLDERCLUB, OPENING, RULES, SEMAPHORE, SENTIMENT_NOTE } from "@/lib/chain";
import { type Poll, turnout } from "@/lib/poll";
import { shares, usd, wholeShares, when } from "@/lib/format";
import { getClubs, getStocks, valueOf } from "@/lib/read";

export const revalidate = 30;

export default async function Landing() {
  const live = await Promise.all([getStocks(), getClubs()]).catch(() => null);
  const clubs = live?.[1] ?? [];
  const notes = clubs.flatMap((c) => c.open?.notes.slice(0, 3).map((n) => ({ ...n, club: c })) ?? []).sort((a, b) => Number(b.at - a.at)).slice(0, 3);
  return (
    <div className="site">
      <header className="bar site-bar">
        <Wordmark />
        <nav className="site-links" aria-label="Site">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/host">For hosts</Link>
          <Link className="btn brass" href="/clubs">Launch app</Link>
        </nav>
      </header>

      <main>
        <section className="hero">
          <h1>The club knows you hold. <span>It never learns which one you are.</span></h1>
          <div className="hero-body">
            <div className="hero-copy">
              <p>Private clubs for TSLAc, NVDAc and AAPLc holders on Base. Vote, post and claim as one of them.</p>
              <div className="row">
                <Link className="btn brass big" href="/clubs">Launch app <ArrowRight size={20} aria-hidden /></Link>
                <a className="btn quiet big" href="#story">Watch the wallet leave</a>
              </div>
              <DoorCheck />
            </div>
            <figure className="hero-photo">
              <Image src="/photos/knocker.webp" alt="A brass lion knocker on a painted club door" width={1100} height={1573} priority sizes="(max-width: 900px) 100vw, 44vw" />
            </figure>
          </div>
        </section>

        <section className="band" id="doors">
          <h2>{clubs.length > 3 ? "Every door on Base" : "Three doors on Base"}</h2>
          {live ? (
            <>
              <p className="band-lede">
                Read from {HOLDERCLUB ? "the club contract, the stock tokens" : "the stock tokens"} and Chainlink at block {live[0].block.toLocaleString("en-US")}.
              </p>
              <div className="door-rows">
                {clubs.map((c) => <Door key={c.id} club={c} stock={live[0].stocks.find((s) => s.symbol === c.symbol)!} />)}
              </div>
            </>
          ) : (
            <p className="empty-state">Base did not answer. The doors and their figures return on the next refresh. <Link href="/clubs">Try the clubs page.</Link></p>
          )}
        </section>

        {live && (
          <section className="band" id="polls">
            <h2>What verified holders think</h2>
            <p className="band-lede">One vote per proven holder, counted on Base, with no wallet next to any answer. {SENTIMENT_NOTE}</p>
            <div className="poll-wall">
              {clubs.slice(0, 3).map((c) => {
                const poll: Poll = c.open?.polls[0] ?? { id: -1, clubId: c.id, ...OPENING[c.id].poll, votes: OPENING[c.id].poll.options.map(() => 0), voted: 0, closesAt: 0 };
                return (
                  <article key={c.id} className="poll">
                    <span className="nameplate">{c.symbol}</span>
                    <h3><Link href={poll.id < 0 ? `/club/${c.id}/polls` : `/club/${c.id}/poll/${poll.id}`}>{poll.question}</Link></h3>
                    {c.open ? <PollBars poll={poll} /> : <ul className="choices">{poll.options.map((x) => <li key={x}>{x}</li>)}</ul>}
                    <p className="poll-meta"><span>{c.open ? turnout(poll, c.open.members) : "Voting opens with the club"}</span></p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section className="band deep" id="story">
          <h2>The wallet leaves. The proof stays.</h2>
          <p className="band-lede">Token gates keep your wallet next to your handle. Here the wallet is checked at the door and never comes in.</p>
          <Story />
        </section>

        <section className="band rooms-band">
          <figure className="room-photo">
            <Image src="/photos/reading-room.webp" alt="Two green leather armchairs and lamps in a library bay window" width={1200} height={1800} sizes="(max-width: 900px) 100vw, 40vw" loading="eager" />
          </figure>
          <div>
            <h2>Rooms to use, every day</h2>
            <ul className="rooms-list big-list">
              <li><Link href="/club/0/polls">The polls</Link> <span>Ask the holders. One vote per seat, and anyone can read the result.</span></li>
              <li><Link href="/club/0/board">The board</Link> <span>Anyone can read. A member pins up to {RULES.notesPerDay} notes a day, and each one can be shared by link.</span></li>
              <li><Link href="/club/0/perks">The perks desk</Link> <span>One claim per seat. The claim becomes a ticket only you can show.</span></li>
              <li><Link href="/club/0/members">The members wall</Link> <span>Identical brass plates. The more plates, the better you are hidden.</span></li>
              <li><Link href="/ticket">The door</Link> <span>The host admits each ticket once and learns nothing else.</span></li>
            </ul>
            {notes.length > 0 && (
              <ul className="notes">
                {notes.map((n) => <Note key={`${n.club.id}-${n.n}`} clubId={n.club.id} n={n.n} at={n.at} text={n.text} />)}
              </ul>
            )}
          </div>
        </section>

        <section className="band paper-band">
          <div>
            <h2>For hosts</h2>
            <p className="band-lede">Run a research session or hand out product access to people who hold, without keeping a list of who they are.</p>
            <ul className="stubs">
              {OPENING.map((c) => (
                <li key={c.id} className="stub">
                  <h3>{c.perk.title}</h3>
                  <p>{String(c.perk.supply)} seats. One per member of the {c.symbol} club.</p>
                </li>
              ))}
            </ul>
            <Link className="btn ink big" href="/host">Open the host desk</Link>
          </div>
          <figure className="stubs-photo">
            <Image src="/photos/ticket-stubs.webp" alt="Two numbered theatre ticket stubs and their envelope from the 1910s" width={869} height={1059} sizes="(max-width: 900px) 100vw, 36vw" loading="eager" />
          </figure>
        </section>

        <section className="band">
          <h2>Enforced by the contract</h2>
          <ul className="enforced">
            <li><b>Shares, not screenshots.</b> The door reads balanceOfUI from the stock token, so splits and multipliers count.</li>
            <li><b>No borrowed seats.</b> A seat is taken at least {RULES.seasonSeconds} seconds after joining and the balance is read again.</li>
            <li><b>Sell and you are out.</b> A seat below the minimum is removed before the relayer sends anything else.</li>
            <li><b>A proof says one thing.</b> It is bound to the exact note or ticket, so a copy cannot say something else.</li>
            <li><b>Anonymous and still rationed.</b> {RULES.notesPerDay} notes a day and one claim per perk, counted without names.</li>
            <li><b>Built on Semaphore.</b> The proofs verify in <a href={basescan("address", SEMAPHORE)} target="_blank" rel="noreferrer">the Semaphore v4 contract on Base</a>.</li>
          </ul>
        </section>

        {live && (
          <section className="band deep">
            <h2>The shares are already on Base</h2>
            <p className="band-lede">Each figure is one call to Base, read at block {live[0].block.toLocaleString("en-US")}.</p>
            <ul className="proof">
              {live[0].stocks.map((s) => (
                <li key={s.symbol}>
                  <b>{wholeShares(s.supplyShares)}</b>
                  <span>{s.symbol} shares on Base, worth {usd(valueOf(s, s.supplyShares))}</span>
                  <details>
                    <summary>Where this comes from</summary>
                    <p>
                      totalSupply times uiMultiplier on <a href={basescan("address", s.token)} target="_blank" rel="noreferrer">the {s.symbol} token</a>. Price {usd(s.price)} per token from
                      latestRoundData on <a href={basescan("address", s.feed)} target="_blank" rel="noreferrer">its Chainlink feed</a>, updated {when(BigInt(s.priceAt))}.
                      The door asks {shares(OPENING[0].minShares)} share.
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="band closing">
          <div className="reply">
            <h2>Your seat is waiting</h2>
            <p>Bring a wallet that holds one hundredth of a share. Leave with a key that holds no name.</p>
            <Link className="btn ink big" href="/clubs">Launch app</Link>
          </div>
          <figure className="oak-photo">
            <Image src="/photos/oak-door.webp" alt="A small brass knocker on an oak door" width={900} height={1200} sizes="(max-width: 900px) 100vw, 30vw" loading="eager" />
          </figure>
        </section>
      </main>

      <Foot>
        <p className="credits">
          Photographs of the world around clubs, from Wikimedia Commons:{" "}
          <a href="https://commons.wikimedia.org/w/index.php?curid=37789387">lion knocker</a> by Slaunger (CC BY-SA 3.0),{" "}
          <a href="https://commons.wikimedia.org/w/index.php?curid=154960541">Westmount Public Library</a> by Rodrigo.Argenton (CC BY-SA 4.0),{" "}
          <a href="https://commons.wikimedia.org/w/index.php?curid=164192018">theatre tickets</a> by Steve Shook (CC BY 2.0),{" "}
          <a href="https://commons.wikimedia.org/wiki/Special:Redirect/page/203064079">door knocker, Venice</a> by Tomasz Chralowicz (CC BY-SA 4.0). Resized; the tickets are cut from their backdrop.
        </p>
      </Foot>
    </div>
  );
}
