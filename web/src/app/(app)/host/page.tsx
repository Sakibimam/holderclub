import type { Metadata } from "next";
import { HostDesk } from "@/components/HostDesk";

export const metadata: Metadata = { title: "Host", description: "Post a perk to a holder club, watch claims and admit members at the door without learning who they are." };

export default function Page() {
  return <HostDesk />;
}
