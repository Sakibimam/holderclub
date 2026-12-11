import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Polls } from "@/components/Polls";
import { headline, turnout } from "@/lib/poll";
import { getPoll } from "@/lib/read";

export const revalidate = 30;

type Params = { params: Promise<{ id: string; n: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id, n } = await params;
  const found = await getPoll(id, n);
  if (!found) return { title: "Poll" };
  const title = headline(found.poll, found.club.symbol);
  const description = turnout(found.poll, found.club.open!.members) + ". Holder sentiment, one anonymous vote per member.";
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function PollPage({ params }: Params) {
  const { id, n } = await params;
  const found = await getPoll(id, n);
  if (!found) notFound();
  const { club, poll } = found;
  return (
    <div className="single">
      <h2>{headline(poll, club.symbol)}</h2>
      <Polls clubId={club.id} initial={club.open!.polls} members={club.open!.members} only={poll.id} />
      <Link className="more" href={`/club/${club.id}/polls`}>All {club.symbol} polls</Link>
    </div>
  );
}
