import { pct } from "@/lib/poll";
import type { Poll } from "@/lib/read";

export function PollBars({ poll }: { poll: Poll }) {
  return (
    <ul className="bars">
      {poll.options.map((option, i) => (
        <li key={i}>
          <span>{option}</span>
          <b>{pct(poll, i)}%</b>
          <i aria-hidden><i style={{ transform: `scaleX(${pct(poll, i) / 100})` }} /></i>
        </li>
      ))}
    </ul>
  );
}
