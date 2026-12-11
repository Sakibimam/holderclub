import { DoorOpen } from "@phosphor-icons/react/ssr";

export const metadata = { title: "Outside the United States only" };

export default function Blocked() {
  return (
    <main className="room solo">
      <p className="wordmark"><DoorOpen size={24} weight="fill" aria-hidden /> Holder Club</p>
      <h1 className="room-title">Outside the United States only</h1>
      <p className="lede">Coinbase tokenized stocks are for eligible persons outside the United States, and so are these clubs.</p>
    </main>
  );
}
