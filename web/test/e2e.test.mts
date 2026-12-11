// Full flow against a fork of Base mainnet: real B20 shares, real Semaphore, real proofs, the real relay route.
//   npm test            needs Foundry 1.9+ (set ANVIL to its anvil binary if it is not first on PATH)
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Identity } from "@semaphore-protocol/identity";
import { Attribution } from "ox/erc8021";
import { createPublicClient, createTestClient, createWalletClient, encodeAbiParameters, http, keccak256, parseAbi, parseEther, toBytes, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { clubAbi } from "../src/lib/abi.ts";
import { prove } from "../src/lib/zk.ts";

const ANVIL_PORT = Number(process.env.ANVIL_PORT ?? 18_000 + (process.pid % 1000));
const APP_PORT = Number(process.env.APP_PORT ?? 19_000 + (process.pid % 1000));
const RPC = `http://127.0.0.1:${ANVIL_PORT}`;
const APP = `http://127.0.0.1:${APP_PORT}`;
const TSLA: Address = "0xb2000000000000000000001e800a7f5189430cD0";
const TSLA_POOL: Address = "0x7A33000372f3F028f074182CCb9d16cBEEfBF920";
const CODE = "holderclub_e2e";
const SUFFIX = Attribution.toDataSuffix({ codes: [CODE] });
const erc20 = parseAbi(["function transfer(address,uint256) returns (bool)"]);
const cwd = fileURLToPath(new URL("..", import.meta.url));

const pub = createPublicClient({ chain: base, transport: http(RPC), pollingInterval: 200 });
const anvil = createTestClient({ chain: base, mode: "anvil", transport: http(RPC) });
const relayerKey = generatePrivateKey();
const relayer = privateKeyToAccount(relayerKey);
const member = privateKeyToAccount(generatePrivateKey());
const memberWallet = createWalletClient({ account: member, chain: base, transport: http(RPC) });
const identity = new Identity();
const procs: ChildProcess[] = [];
let club: Address;

const until = async (fn: () => Promise<unknown>, ms = 60_000) => {
  const end = Date.now() + ms;
  for (;;) {
    try { return await fn(); } catch (e) { if (Date.now() > end) throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
};
const relay = async (body: object, headers: Record<string, string> = {}) => {
  const res = await fetch(`${APP}/api/relay`, {
    method: "POST", headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
  });
  return { status: res.status, body: await res.json() };
};
const read = <T,>(functionName: string, args: unknown[] = []) =>
  pub.readContract({ address: club, abi: clubAbi, functionName, args } as never) as Promise<T>;
const sentByRelayer = async (hash: Hex) => {
  const tx = await pub.getTransaction({ hash });
  assert.equal(tx.from.toLowerCase(), relayer.address.toLowerCase(), "the member's wallet must not send the action");
  assert.ok(tx.input.endsWith(SUFFIX.slice(2)), "builder code suffix missing");
};
const commitments = async () => (await read<[Address[], bigint[], bigint]>("roster", [0n]))[1];
const postProof = async (text: string) => {
  const day = (await pub.getBlock()).timestamp / 86_400n;
  const scope = await read<bigint>("postScope", [0n, day, 0n]);
  return prove(identity, await commitments(), BigInt(keccak256(toBytes(text))), scope);
};

before(async () => {
  procs.push(spawn(process.env.ANVIL ?? "anvil", [
    "--fork-url", process.env.BASE_RPC_URL ?? "https://mainnet.base.org", "--fork-block-number", "68868433", "--hardfork", "base:Denim", "--timeout", "10000", "--retries", "10", "--block-time", "1", "--port", String(ANVIL_PORT), "--silent",
  ], { stdio: "inherit" }));
  const t0 = Date.now();
  const step = (s: string) => console.error(`setup ${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`);
  await until(() => pub.getBlockNumber());
  step("fork up");
  assert.equal(procs[0].exitCode, null, "anvil did not start");
  for (const a of [relayer.address, member.address, TSLA_POOL]) await anvil.setBalance({ address: a, value: parseEther("1") });

  const out = execFileSync("node", ["scripts/deploy.mts"], {
    cwd, encoding: "utf8", env: { ...process.env, DEPLOYER_PRIVATE_KEY: relayerKey, RPC_URL: RPC, NEXT_PUBLIC_BUILDER_CODE: CODE },
  });
  club = /NEXT_PUBLIC_HOLDERCLUB_ADDRESS=(0x[0-9a-fA-F]{40})/.exec(out)![1] as Address;

  step("deployed");
  await anvil.impersonateAccount({ address: TSLA_POOL });
  const pool = createWalletClient({ account: TSLA_POOL, chain: base, transport: http(RPC) });
  await pub.waitForTransactionReceipt({ hash: await pool.writeContract({ address: TSLA, abi: erc20, functionName: "transfer", args: [member.address, 2_000_000n] }) });

  step("member funded");
  procs.push(spawn("node_modules/.bin/next", ["dev", "-p", String(APP_PORT)], {
    cwd, stdio: "ignore", detached: true,
    env: { ...process.env, NEXT_PUBLIC_HOLDERCLUB_ADDRESS: club, NEXT_PUBLIC_RPC_URL: RPC, NEXT_PUBLIC_BUILDER_CODE: CODE, RELAYER_PRIVATE_KEY: relayerKey },
  }));
  await until(() => fetch(APP));
  step("app up");
}, { timeout: 600_000 });

after(() => {
  procs[0]?.kill("SIGINT"); // lets anvil write its fork cache, so the next run reads the pinned block locally
  if (procs[1]?.pid) process.kill(-procs[1].pid); // next dev forks a server process; stop the group
});

test("join from the wallet, then the relayer seats the member", { timeout: 120_000 }, async () => {
  const hash = await memberWallet.writeContract({ address: club, abi: clubAbi, functionName: "join", args: [0n, identity.commitment], dataSuffix: SUFFIX });
  await pub.waitForTransactionReceipt({ hash });
  const early = await relay({ kind: "activate", clubId: 0, wallet: member.address });
  assert.equal(early.body.error, "NotReady");
  await anvil.increaseTime({ seconds: 61 });
  await anvil.mine({ blocks: 1 });
  const res = await relay({ kind: "activate", clubId: 0, wallet: member.address });
  assert.equal(res.status, 200, res.body.error);
  await sentByRelayer(res.body.hash);
});

test("a note reaches the board with no member wallet attached, once per slot", { timeout: 120_000 }, async () => {
  const proof = await postProof("Margins matter more than deliveries.");
  const body = { kind: "post", clubId: 0, slot: 0, text: "Margins matter more than deliveries.", proof };
  const res = await relay(body);
  assert.equal(res.status, 200, res.body.error);
  await sentByRelayer(res.body.hash);
  const posts = await read<{ text: string }[]>("latestPosts", [0n, 5n]);
  assert.deepEqual(posts.map((p) => p.text), ["Margins matter more than deliveries."]);
  assert.equal((await relay(body)).body.error, "NullifierSpent");
});

test("a perk claim stamps a ticket", { timeout: 120_000 }, async () => {
  const secret = generatePrivateKey();
  const ticket = keccak256(secret);
  const proof = await prove(identity, await commitments(), BigInt(ticket), await read<bigint>("claimScope", [0n]));
  const res = await relay({ kind: "claim", perkId: 0, ticket, proof });
  assert.equal(res.status, 200, res.body.error);
  await sentByRelayer(res.body.hash);
  assert.equal(await read<bigint>("ticketPerk", [ticket]), 1n);
});

test("a vote is counted once, with no member wallet attached", { timeout: 120_000 }, async () => {
  const proof = await prove(identity, await commitments(), 1n, await read<bigint>("voteScope", [0n]));
  const body = { kind: "vote", pollId: 0, option: 1, proof };
  assert.equal((await relay({ ...body, option: 2 })).body.error, "WrongMessage", "the relayer cannot move a vote");
  const res = await relay(body);
  assert.equal(res.status, 200, res.body.error);
  await sentByRelayer(res.body.hash);
  assert.equal((await relay(body)).body.error, "NullifierSpent");
  const polls = await read<{ votes: bigint[] }[]>("polls");
  assert.deepEqual(polls[0].votes, [0n, 1n, 0n]);
});

test("a member opens a poll through the relayer, once a day", { timeout: 120_000 }, async () => {
  const block = await pub.getBlock();
  const question = "Add on the next dip?";
  const options = ["Yes", "No"];
  const closesAt = block.timestamp + 86_400n;
  const message = BigInt(keccak256(encodeAbiParameters([{ type: "string" }, { type: "string[]" }, { type: "uint64" }], [question, options, closesAt])));
  const scope = await read<bigint>("proposalScope", [0n, block.timestamp / 86_400n]);
  const proof = await prove(identity, await commitments(), message, scope);
  const res = await relay({ kind: "propose", clubId: 0, question, options, closesAt, proof });
  assert.equal(res.status, 200, res.body.error);
  await sentByRelayer(res.body.hash);
  assert.equal((await read<{ question: string }[]>("polls")).at(-1)!.question, question);
});

test("requests from the United States are refused", async () => {
  const res = await relay({ kind: "post" }, { "x-vercel-ip-country": "US" });
  assert.equal(res.status, 451);
  for (const path of ["/club/0", "/club/0/board", "/club/0/perks", "/club/0/members", "/club/0/polls", "/ticket", "/host", "/api/relay", "/club/0/poll/0/x"]) {
    assert.equal((await fetch(APP + path, { headers: { "x-vercel-ip-country": "US" } })).status, 451, path);
  }
  // reading is open: the landing, the directory, how it works, and shared poll and note pages
  for (const path of ["/", "/clubs", "/how-it-works", "/club/0/note/0", "/club/0/poll/0", "/club/0/poll/0/opengraph-image", "/photos/knocker.webp"]) {
    assert.notEqual((await fetch(APP + path, { headers: { "x-vercel-ip-country": "US" } })).status, 451, path);
  }
});

test("every room renders what the chain holds", { timeout: 400_000 }, async () => {
  const page = async (path: string) => {
    const res = await fetch(APP + path);
    assert.equal(res.status, 200, path);
    return (await res.text()).replaceAll("<!-- -->", "");
  };
  const note = "Margins matter more than deliveries.";
  assert.match(await page("/clubs"), /Shares held together/);
  assert.ok((await page("/club/0")).includes(note), "overview shows the latest note");
  assert.ok((await page("/club/0/board")).includes(note), "board is readable without a wallet");
  assert.ok((await page("/club/0/note/0")).includes("A TSLAc holder wrote"));
  assert.match(await page("/club/0/perks"), /The perks desk/);
  assert.match(await page("/club/0/members"), /1 seat/);
  const result = 'TSLAc holders, verified onchain: 100% say &quot;Holding&quot;.';
  assert.ok((await page("/club/0/poll/0")).includes(result), "poll page states the result");
  assert.ok((await page("/club/0/polls")).includes("Add on the next dip?"));
  assert.ok((await page("/club/0/polls")).includes("1 of 1 member voted"));
  for (const path of ["/club/0/poll/0", "/club/0/note/0"]) {
    const url = (await page(path)).match(/property="og:image" content="([^"]+)"/)![1].replaceAll("&amp;", "&");
    const card = await fetch(APP + new URL(url).pathname + new URL(url).search);
    assert.equal(card.headers.get("content-type"), "image/png", path);
    assert.ok((await card.arrayBuffer()).byteLength > 10_000);
  }
});

test("selling the shares closes the seat before the next action", { timeout: 120_000 }, async () => {
  const day = (await pub.getBlock()).timestamp / 86_400n;
  const text = "Still here?";
  const proof = await prove(identity, await commitments(), BigInt(keccak256(toBytes(text))), await read<bigint>("postScope", [0n, day, 1n]));
  await pub.waitForTransactionReceipt({ hash: await memberWallet.writeContract({ address: TSLA, abi: erc20, functionName: "transfer", args: [TSLA_POOL, 2_000_000n] }) });
  const res = await relay({ kind: "post", clubId: 0, slot: 1, text, proof });
  assert.equal(res.status, 409, JSON.stringify(res.body));
  assert.equal((await read<{ members: bigint }[]>("clubs"))[0].members, 0n);
  assert.equal((await read<unknown[]>("latestPosts", [0n, 5n])).length, 1);
});
