"use client";
import { useWallet } from "./useWallet";

/** What a visitor needs to hear, and a connected holder does not. */
export function Disconnected({ children }: { children: React.ReactNode }) {
  const address = useWallet();
  return address ? null : children;
}
