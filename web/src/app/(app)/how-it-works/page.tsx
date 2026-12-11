import type { Metadata } from "next";
import { privateKeyToAccount } from "viem/accounts";
import { Story } from "@/components/Story";
import { basescan, HOLDERCLUB, RULES, SEMAPHORE } from "@/lib/chain";
import { short } from "@/lib/format";
import { getRelayedTx } from "@/lib/read";

export const revalidate = 300;
export const metadata: Metadata = { title: "How it works", description: "What your wallet shows, what leaves with it, and what the club keeps. The privacy model in plain words, with the contract facts." };

const LEDGER = [
  ["Join", "Your wallet, once", "This wallet holds at least the minimum, and registers a random key."],
  ["Take the seat", "Relayer", `After ${RULES.seasonSeconds} seconds the key joins the club's group.`],
  ["Pin a note", "Relayer", "A current member wrote this."],
  ["Vote in a poll", "Relayer", "A current member picked this answer. One vote per member."],
  ["Claim a perk", "Relayer", "A current member took one seat and holds this ticket."],
  ["Admit a ticket", "Club host", "This ticket is used."],
  ["Sell the shares", "Anyone can evict", "That seat leaves the group before the next action."],
];

export default async function HowItWorks() {
  const key = process.env.RELAYER_PRIVATE_KEY as `0x${string}` | undefined;
  const relayer = key ? privateKeyToAccount(key).address : undefined;
  const tx = await getRelayedTx();
  const facts: [string, string, string?][] = [
    ["Membership proofs", "Semaphore v4 on Base, one group for each club", basescan("address", SEMAPHORE)],
    ...(HOLDERCLUB ? [["Club contract", short(HOLDERCLUB), basescan("address", HOLDERCLUB)] as [string, string, string]] : []),
    ...(relayer ? [["Relayer that sends your actions", short(relayer), basescan("address", relayer)] as [string, string, string]] : []),
    ...(tx ? [["A real relayed transaction", short(tx), basescan("tx", tx)] as [string, string, string]] : []),
    ["Season before a seat", `${RULES.seasonSeconds} seconds, then the balance is read again`],
    ["Old member lists stay valid for", `${RULES.rootTtlSeconds} seconds`],
    ["Notes per member per day", String(RULES.notesPerDay)],
    ["Claims per member per perk", "1"],
    ["Votes per member per poll", "1"],
  ];
  return (
    <main className="room">
      <h1 className="room-title">The wallet leaves. The proof stays.</h1>
      <p className="lede">Your wallet shows the shares once, drops a key in the box and goes home. The key is all the club ever sees again.</p>
      <Story />
      <h2>What Base learns at each step</h2>
      <ul className="ledger">
        {LEDGER.map(([step, who, learns]) => (
          <li key={step}><b>{step}</b><span>{who}</span><span>{learns}</span></li>
        ))}
      </ul>
      <h2>The facts you can check</h2>
      <dl className="facts">
        {facts.map(([term, value, href]) => (
          <div key={term}><dt>{term}</dt><dd>{href ? <a href={href} target="_blank" rel="noreferrer">{value}</a> : value}</dd></div>
        ))}
      </dl>
    </main>
  );
}
