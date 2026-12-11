import type { Metadata } from "next";
import { TicketDesk } from "@/components/TicketDesk";

export const metadata: Metadata = { title: "Ticket desk", description: "Paste a member's ticket. Base confirms it was claimed and the host admits it once." };

export default function Page() {
  return <TicketDesk />;
}
