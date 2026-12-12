// Runs the product's core flow as real transactions on Base Sepolia (or an anvil fork of it):
// join from a member wallet, activation by the relayer, then note, vote, perk claim and redeem with real zero knowledge proofs.
//   node --env-file=../.env scripts/sepolia-flow.mts      RPC_URL defaults to https://sepolia.base.org
// Needs contracts/script/DeploySepolia.s.sol deployed first (.progress/sepolia-addresses.json) and DEPLOYER_PRIVATE_KEY and MEMBER_SEPOLIA_PRIVATE_KEY in the env.
import { readFileSync, writeFileSync } from "node:fs";
import { Identity } from "@semaphore-protocol/identity";
import { BaseError, ContractFunctionRevertedError, createPublicClient, createWalletClient, encodeAbiParameters, formatEther, http, keccak256, parseAbi, parseEther, toBytes, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { prove } from "../src/lib/zk.ts";

const root = (p: string) => new URL("../../" + p, import.meta.url);
const abi = JSON.parse(readFileSync(root("contracts/out/HolderClub.sol/HolderClub.json"), "utf8")).abi;
const addrs = JSON.parse(readFileSync(root(".progress/sepolia-addresses.json"), "utf8")) as { holderclub: Address; tokens: Address[] };
const club = addrs.holderclub;
const token = addrs.tokens[0];
const tokenAbi = parseAbi(["function mint(address,uint256)", "function balanceOfUI(address) view returns (uint256)"]);

const transport = http(process.env.RPC_URL ?? "https://sepolia.base.org");
const pub = createPublicClient({ chain: baseSepolia, transport, pollingInterval: 1000 });
const relayer = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY as Hex); // deployer is host and relayer
const member = privateKeyToAccount(process.env.MEMBER_SEPOLIA_PRIVATE_KEY as Hex);
const relayerWallet = createWalletClient({ account: relayer, chain: baseSepolia, transport });
const memberWallet = createWalletClient({ account: member, chain: baseSepolia, transport });
const stateFile = root(".progress/sepolia-identity.json");
let secret: string;
try { secret = JSON.parse(readFileSync(stateFile, "utf8")).secret; } catch { secret = generatePrivateKey(); writeFileSync(stateFile, JSON.stringify({ secret })); }
const identity = new Identity(secret);

const steps: { step: string; hash: Hex; block: string; proves: string; from: Address }[] = [];
const sent = async (step: string, proves: string, who: typeof relayerWallet, req: Record<string, unknown>) => {
  const hash = await who.writeContract(req as never);
  const r = await pub.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`${step} reverted ${hash}`);
  steps.push({ step, hash, block: r.blockNumber.toString(), proves, from: who.account.address });
  console.log(step, hash, "block", r.blockNumber);
  return r;
};
const read = <T,>(fn: string, args: unknown[], block: bigint) => pub.readContract({ address: club, abi, functionName: fn, args, blockNumber: block } as never) as Promise<T>;
const revertName = async (req: Record<string, unknown>) => {
  try { await pub.simulateContract({ address: club, abi, account: relayer, ...req } as never); return "NO REVERT"; }
  catch (e) {
    const err = e instanceof BaseError ? e.walk((x) => x instanceof ContractFunctionRevertedError) : null;
    return err instanceof ContractFunctionRevertedError ? err.data?.errorName ?? err.reason ?? "revert" : String(e).slice(0, 200);
  }
};

console.log("relayer/host", relayer.address, formatEther(await pub.getBalance({ address: relayer.address })), "ETH");
console.log("member", member.address, "identity commitment", identity.commitment);
if ((await pub.getBalance({ address: member.address })) < parseEther("0.00003")) {
  const hash = await relayerWallet.sendTransaction({ to: member.address, value: parseEther("0.00005") });
  const r = await pub.waitForTransactionReceipt({ hash });
  steps.push({ step: "fund member wallet", hash, block: r.blockNumber.toString(), proves: "member wallet holds gas ETH, separate from the relayer", from: relayer.address });
}

// 1. member mints test shares from the open test faucet
let r = await sent("mint test shares", "the member wallet holds 2 tTSLA, read back through balanceOfUI", memberWallet,
  { address: token, abi: tokenAbi, functionName: "mint", args: [member.address, 200_000_000n] });
const shares = (await pub.readContract({ address: token, abi: tokenAbi, functionName: "balanceOfUI", args: [member.address], blockNumber: r.blockNumber })) as bigint;
if (shares !== 200_000_000n) throw new Error("mint not visible");

// 2. join, then wait the season
r = await sent("join club 0", "JoinRequested: a wallet holding the minimum registers an anonymous identity commitment", memberWallet,
  { address: club, abi, functionName: "join", args: [0n, identity.commitment] });
const joinedAt = (await pub.getBlock({ blockNumber: r.blockNumber })).timestamp;
const early = await revertName({ functionName: "activate", args: [0n, member.address] });
console.log("activate before the season ->", early);
if (early !== "NotReady") throw new Error("season guard did not hold: " + early);
const local = /127\.0\.0\.1|localhost/.test(process.env.RPC_URL ?? "");
if (local) { // a fork's clock only moves when told to
  await pub.request({ method: "evm_increaseTime", params: [62] } as never);
  await pub.request({ method: "evm_mine", params: [] } as never);
}
while ((await pub.getBlock()).timestamp < joinedAt + 61n) await new Promise((res) => setTimeout(res, 2000));

// 3. relayer activates
r = await sent("activate member (relayer)", "Activated: after the season the relayer seats the member in the club's Semaphore group", relayerWallet,
  { address: club, abi, functionName: "activate", args: [0n, member.address] });
const [wallets, commitments] = await read<[Address[], bigint[], bigint]>("roster", [0n], r.blockNumber);
if (wallets.length !== 1 || commitments[0] !== identity.commitment) throw new Error("roster mismatch");
const members = (await read<{ members: bigint }[]>("clubs", [], r.blockNumber))[0].members;
console.log("club 0 members", members);

const dayAt = async () => (await pub.getBlock()).timestamp / 86_400n;

// 4. note
const text = "Test note from a verified tTSLA holder on Base Sepolia.";
let proof = await prove(identity, commitments, BigInt(keccak256(toBytes(text))), await read<bigint>("postScope", [0n, await dayAt(), 0n], r.blockNumber));
r = await sent("post a note (relayer, zero knowledge proof)", "Posted: a note on the board with no member wallet attached", relayerWallet,
  { address: club, abi, functionName: "post", args: [0n, 0n, text, proof] });
const posts = await read<{ text: string }[]>("latestPosts", [0n, 5n], r.blockNumber);
if (posts.at(-1)?.text !== text) throw new Error("note missing");
const nullifierSpent = await revertName({ functionName: "post", args: [0n, 0n, text, proof] });
console.log("second post with the same proof ->", nullifierSpent);

// 5. vote
const option = 1n;
proof = await prove(identity, commitments, option, await read<bigint>("voteScope", [0n], r.blockNumber));
const moved = await revertName({ functionName: "vote", args: [0n, 2n, proof] });
console.log("relayer changes the option ->", moved);
r = await sent("vote in poll 0 (relayer, zero knowledge proof)", "Voted: one proven holder's vote counted, option 1 (Holding)", relayerWallet,
  { address: club, abi, functionName: "vote", args: [0n, option, proof] });
const votes = (await read<{ votes: bigint[] }[]>("polls", [], r.blockNumber))[0].votes;
console.log("poll 0 tally", votes);
if (votes.map(String).join() !== "0,1,0") throw new Error("tally wrong");
const second = await revertName({ functionName: "vote", args: [0n, option, proof] });
console.log("second vote with the same identity ->", second);

// 6. claim a perk ticket, 7. host redeems
const ticketSecret = generatePrivateKey();
const ticket = keccak256(ticketSecret);
proof = await prove(identity, commitments, BigInt(ticket), await read<bigint>("claimScope", [0n], r.blockNumber));
r = await sent("claim a perk ticket (relayer, zero knowledge proof)", "Claimed: a ticket hash is stamped for perk 0 with no wallet link", relayerWallet,
  { address: club, abi, functionName: "claim", args: [0n, ticket, proof] });
if ((await read<bigint>("ticketPerk", [ticket], r.blockNumber)) !== 1n) throw new Error("ticket not stamped");
r = await sent("host redeems the ticket", "Redeemed: the host admits the bearer of the ticket secret, once", relayerWallet,
  { address: club, abi, functionName: "redeem", args: [ticketSecret] });
if (!(await read<boolean>("ticketRedeemed", [ticket], r.blockNumber))) throw new Error("not redeemed");
const again = await revertName({ functionName: "redeem", args: [ticketSecret] });
console.log("redeem twice ->", again);

// no action but the join and mint came from the member wallet
for (const s of steps) if (s.step.includes("relayer") && s.from === member.address) throw new Error("member sent a relayed action");
writeFileSync(root(".progress/sepolia-flow.json"), JSON.stringify({ club, token, member: member.address, relayer: relayer.address, steps, guards: { earlyActivate: early, secondPostSameProof: nullifierSpent, relayerMovesVote: moved, secondVoteSameIdentity: second, redeemTwice: again }, tally: votes.map(String), members: members.toString() }, null, 1));
console.log("done");
