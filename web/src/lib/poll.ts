export type Poll = { id: number; clubId: number; question: string; options: string[]; votes: number[]; voted: number; closesAt: number };

export const toPoll = (p: { clubId: bigint; closesAt: bigint; question: string; options: readonly string[]; votes: readonly bigint[] }, id: number): Poll => ({
  id,
  clubId: Number(p.clubId),
  question: p.question,
  options: [...p.options],
  votes: p.votes.map(Number),
  voted: p.votes.reduce((n, v) => n + Number(v), 0),
  closesAt: Number(p.closesAt),
});

export const pct = (poll: Poll, i: number) => (poll.voted ? Math.round((poll.votes[i] / poll.voted) * 100) : 0);

/** The leading option as a sentence, or the question while nobody has voted. */
export function headline(poll: Poll, symbol: string) {
  if (!poll.voted) return `${symbol} holders are voting: ${poll.question}`;
  const top = Math.max(...poll.votes);
  const leaders = poll.options.filter((_, i) => poll.votes[i] === top);
  if (leaders.length > 1) return `${symbol} holders, verified onchain, are split on: ${poll.question}`;
  return `${symbol} holders, verified onchain: ${pct(poll, poll.votes.indexOf(top))}% say "${leaders[0]}".`;
}

export const turnout = (poll: Poll, members: number) =>
  members === 0 && poll.voted === 0 ? "Waiting for the first member" : `${poll.voted} of ${members} ${members === 1 ? "member" : "members"} voted`;
