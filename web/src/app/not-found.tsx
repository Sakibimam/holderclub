import Link from "next/link";
import { Wordmark } from "@/components/Chrome";

export default function NotFound() {
  return (
    <main className="room solo">
      <Wordmark />
      <h1 className="room-title">No room behind this door</h1>
      <p className="lede">The address does not match a club, a note or a page.</p>
      <Link className="btn brass" href="/clubs">See the clubs</Link>
    </main>
  );
}
