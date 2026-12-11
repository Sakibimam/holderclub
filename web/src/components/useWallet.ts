"use client";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";

/** The connected address, only once this part of the page has mounted: the server never knows it. */
export function useWallet() {
  const { address } = useAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? address : undefined;
}
