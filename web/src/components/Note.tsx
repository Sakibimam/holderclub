import Link from "next/link";
import { when } from "@/lib/format";
import { CopyLink } from "./CopyLink";

export function Note({ clubId, n, at, text }: { clubId: number; n: number; at: bigint; text: string }) {
  const href = `/club/${clubId}/note/${n}`;
  return (
    <li className="note">
      <p>{text}</p>
      <footer>
        <span>one of the members</span>
        <Link href={href}>{when(at)}</Link>
        <CopyLink path={href} />
      </footer>
    </li>
  );
}
