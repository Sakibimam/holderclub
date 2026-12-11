"use client";
import { useState } from "react";
import { Check, LinkSimple } from "@phosphor-icons/react";

export function CopyLink({ path, label }: { path: string; label?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(new URL(path, location.origin).href);
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }
  return (
    <button type="button" className={label ? "btn quiet" : "icon-btn"} onClick={copy} aria-label={done ? "Link copied" : "Copy link to this note"}>
      {done ? <Check size={18} aria-hidden /> : <LinkSimple size={18} aria-hidden />}
      {label && <span>{done ? "Link copied" : label}</span>}
    </button>
  );
}
