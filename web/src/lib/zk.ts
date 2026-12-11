import { Group } from "@semaphore-protocol/group";
import { Identity } from "@semaphore-protocol/identity";
import { generateProof } from "@semaphore-protocol/proof";
import { poseidon2 } from "poseidon-lite/poseidon2";
import { keccak256, toHex } from "viem";

/** Rebuilds the club's Semaphore tree from the contract roster (leaf order, zero for removed leaves). */
export function buildGroup(commitments: readonly bigint[]): Group {
  const group = new Group(commitments.map((c) => c || 1n));
  commitments.forEach((c, i) => {
    if (c === 0n) group.removeMember(i);
  });
  return group;
}

export function evictionSiblings(commitments: readonly bigint[], leaf: number): bigint[] {
  return buildGroup(commitments).generateMerkleProof(leaf).siblings.map(BigInt);
}

/** The nullifier a proof by this identity will carry in this scope, without generating the proof. */
export function nullifierFor(identity: Identity, scope: bigint): bigint {
  const hashed = BigInt(keccak256(toHex(scope, { size: 32 }))) >> 8n;
  return poseidon2([hashed, identity.secretScalar]);
}

export type Proof = {
  merkleTreeDepth: bigint;
  merkleTreeRoot: bigint;
  nullifier: bigint;
  message: bigint;
  scope: bigint;
  points: readonly [bigint, bigint, bigint, bigint, bigint, bigint, bigint, bigint];
};

export async function prove(identity: Identity, commitments: readonly bigint[], message: bigint, scope: bigint): Promise<Proof> {
  const p = await generateProof(identity, buildGroup(commitments), message, scope);
  return {
    merkleTreeDepth: BigInt(p.merkleTreeDepth),
    merkleTreeRoot: BigInt(p.merkleTreeRoot),
    nullifier: BigInt(p.nullifier),
    message: BigInt(p.message),
    scope: BigInt(p.scope),
    points: p.points.map(BigInt) as unknown as Proof["points"],
  };
}
