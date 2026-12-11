// Foundry FFI helper: real Semaphore identities and proofs for the fork tests.
//   commitment <secret>
//   siblings <leafIndex> <commitment>...
//   proof <secret> <message> <scope> <commitment>...
import { Identity } from "@semaphore-protocol/identity";
import { encodeAbiParameters } from "viem";
import { evictionSiblings, nullifierFor, prove } from "../src/lib/zk.ts";

const [cmd, ...args] = process.argv.slice(2);
let out: string;
if (cmd === "commitment") {
  out = encodeAbiParameters([{ type: "uint256" }], [new Identity(args[0]).commitment]);
} else if (cmd === "siblings") {
  out = encodeAbiParameters([{ type: "uint256[]" }], [evictionSiblings(args.slice(1).map(BigInt), Number(args[0]))]);
} else {
  const [secret, message, scope, ...commitments] = args;
  const id = new Identity(secret);
  const p = await prove(id, commitments.map(BigInt), BigInt(message), BigInt(scope));
  if (p.nullifier !== nullifierFor(id, BigInt(scope))) throw new Error("nullifierFor disagrees with the circuit");
  out = encodeAbiParameters(
    [{ type: "tuple", components: [
      { name: "merkleTreeDepth", type: "uint256" }, { name: "merkleTreeRoot", type: "uint256" },
      { name: "nullifier", type: "uint256" }, { name: "message", type: "uint256" },
      { name: "scope", type: "uint256" }, { name: "points", type: "uint256[8]" },
    ] }],
    [p],
  );
}
process.stdout.write(out);
process.exit(0);
