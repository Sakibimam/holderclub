import { CheckCircle, CircleDashed, CircleNotch } from "@phosphor-icons/react";

/** Where a proof is on its way from this browser to Base. step 3 means done, -1 hides. */
export function Steps({ labels, step }: { labels: string[]; step: number }) {
  if (step < 0) return null;
  const done = labels.length - 1;
  return (
    <ol className="steps" aria-live="polite">
      {labels.map((label, i) => {
        const state = i < step || step === done ? "done" : i === step ? "now" : "next";
        return (
          <li key={label} data-state={state}>
            {state === "done" ? <CheckCircle size={19} weight="fill" aria-hidden /> : state === "now" ? <CircleNotch size={19} className="spin" aria-hidden /> : <CircleDashed size={19} aria-hidden />}
            {label}
          </li>
        );
      })}
    </ol>
  );
}
