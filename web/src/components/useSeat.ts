"use client";
import { useCallback, useEffect, useState } from "react";
import { useClubs, useRoster } from "@/lib/hooks";
import { allIdentities } from "@/lib/identity";

/** The club as the chain has it, plus the seat found from the keys in this browser, with no wallet connected. */
export function useSeat(id: number) {
  const clubs = useClubs();
  const roster = useRoster(id);
  const [version, setVersion] = useState(0);
  const [seat, setSeat] = useState(-1);
  const commitments = roster.data?.[1];

  useEffect(() => {
    if (!commitments) return;
    const mine = allIdentities(id).map((i) => i.commitment);
    setSeat(commitments.findIndex((c) => c !== 0n && mine.includes(c)));
  }, [id, commitments, version]);

  return {
    club: clubs.data?.[id],
    commitments,
    total: roster.data?.[2],
    seat,
    refresh: useCallback(() => setVersion((v) => v + 1), []),
    failed: clubs.isError || roster.isError,
  };
}
