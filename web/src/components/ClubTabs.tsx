"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function ClubTabs({ id }: { id: number }) {
  const path = usePathname();
  const root = `/club/${id}`;
  const tabs = [["", "Overview"], ["/board", "Board"], ["/polls", "Polls"], ["/perks", "Perks desk"], ["/members", "Members wall"]];
  return (
    <nav className="tabs" aria-label="Rooms of this club">
      {tabs.map(([seg, label]) => (
        <Link key={label} href={root + seg} aria-current={path === root + seg || (seg === "/board" && path.startsWith(root + "/note")) || (seg === "/polls" && path.startsWith(root + "/poll")) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
