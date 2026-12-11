"use client";
import { useState } from "react";
import type { Hex } from "viem";
import { usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { base } from "wagmi/chains";
import { clubAbi } from "./abi";
import { DATA_SUFFIX, HOLDERCLUB } from "./chain";

/** One signed call to the club contract, with the Builder Code suffix, waited to success. */
export function useClubWrite() {
  const client = usePublicClient()!;
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [hash, setHash] = useState<Hex>();

  async function run(functionName: "createClub" | "addPerk" | "redeem" | "openPoll", args: readonly unknown[]) {
    setError("");
    setHash(undefined);
    try {
      setBusy("Confirm in your wallet");
      await switchChainAsync({ chainId: base.id });
      const sent = await writeContractAsync({ address: HOLDERCLUB!, abi: clubAbi, functionName, args, dataSuffix: DATA_SUFFIX, chainId: base.id } as never);
      setBusy("Waiting for Base");
      const receipt = await client.waitForTransactionReceipt({ hash: sent });
      if (receipt.status !== "success") throw new Error("The transaction reverted");
      setHash(sent);
      setBusy("");
      return true;
    } catch (e) {
      setError((e as Error).message.split("\n")[0]);
      setBusy("");
      return false;
    }
  }
  return { run, busy, error, hash };
}
