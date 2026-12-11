import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLink } from "@/components/CopyLink";
import { basescan, HOLDERCLUB } from "@/lib/chain";
import { when } from "@/lib/format";
import { getNote } from "@/lib/read";

export const revalidate = 60;

type Params = { params: Promise<{ id: string; n: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id, n } = await params;
  const found = await getNote(id, n);
  if (!found) return { title: "Note" };
  const title = `A ${found.club.symbol} holder wrote`;
  return { title, description: found.note.text, openGraph: { title, description: found.note.text }, twitter: { card: "summary_large_image", title, description: found.note.text } };
}

export default async function NotePage({ params }: Params) {
  const { id, n } = await params;
  const found = await getNote(id, n);
  if (!found) notFound();
  const { club, note } = found;
  const members = club.open!.members;
  return (
    <section className="single">
      <h2>A {club.symbol} holder wrote</h2>
      <article className="note solo-note">
        <p>{note.text}</p>
        <footer>
          <span>one of the members</span>
          <time>{when(note.at)}</time>
        </footer>
      </article>
      <p className="soft">
        Base checked a zero knowledge proof that the writer held a seat in this club. {members === 1 ? "1 member holds a seat" : `${members} members hold seats`} today, and the note does not say which one wrote it.
      </p>
      <div className="row">
        <CopyLink path={`/club/${club.id}/note/${note.n}`} label="Copy link" />
        <Link className="btn brass" href={`/club/${club.id}/board`}>Read the board</Link>
        <a className="btn quiet" href={basescan("address", HOLDERCLUB!)} target="_blank" rel="noreferrer">Club contract</a>
      </div>
    </section>
  );
}
