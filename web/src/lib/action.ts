import type { Identity } from "@semaphore-protocol/identity";
import type { PublicClient } from "viem";
import { clubAbi } from "./abi";
import { HOLDERCLUB } from "./chain";
import { allIdentities } from "./identity";
import { nullifierFor } from "./zk";

/** The identity in this browser that currently has a seat in the club. */
export function seatedIdentity(clubId: number, commitments: readonly bigint[]): Identity {
  const identity = allIdentities(clubId).find((i) => commitments.includes(i.commitment));
  if (!identity) throw new Error("This browser has no seat in this club");
  return identity;
}

export const isSpent = (client: PublicClient, identity: Identity, scope: bigint) =>
  client.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "nullifierUsed", args: [nullifierFor(identity, scope)] });
