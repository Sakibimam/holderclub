// Deploys HolderClub and opens the TSLAc, NVDAc and AAPLc clubs with one perk and one poll each.
//   node scripts/deploy.mts            reads DEPLOYER_PRIVATE_KEY, RPC_URL and NEXT_PUBLIC_BUILDER_CODE
// Build the artifact first: forge build (in ../contracts).
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, formatEther, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { clubAbi } from "../src/lib/abi.ts";
import { DATA_SUFFIX, OPENING, POLL_DAYS, SEMAPHORE } from "../src/lib/chain.ts";

const artifact = JSON.parse(readFileSync(new URL("../../contracts/out/HolderClub.sol/HolderClub.json", import.meta.url), "utf8"));
const account = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY as Hex);
const transport = http(process.env.RPC_URL ?? "https://mainnet.base.org");
const pub = createPublicClient({ chain: base, transport });
const wallet = createWalletClient({ account, chain: base, transport });

const mined = async (hash: Hex) => {
  const r = await pub.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`reverted ${hash}`);
  return r;
};

console.log("deployer", account.address, formatEther(await pub.getBalance({ address: account.address })), "ETH");
const deployed = await mined(
  await wallet.deployContract({ abi: artifact.abi, bytecode: artifact.bytecode.object, args: [SEMAPHORE], dataSuffix: DATA_SUFFIX }),
);
const address = deployed.contractAddress!;
console.log("NEXT_PUBLIC_HOLDERCLUB_ADDRESS=" + address);

for (const club of OPENING) {
  await mined(await wallet.writeContract({
    address, abi: clubAbi, functionName: "createClub", args: [club.token, club.minShares, club.name], dataSuffix: DATA_SUFFIX,
  }));
  await mined(await wallet.writeContract({
    address, abi: clubAbi, functionName: "addPerk", args: [BigInt(club.id), club.perk.supply, club.perk.title], dataSuffix: DATA_SUFFIX,
  }));
  const closesAt = (await pub.getBlock()).timestamp + BigInt(POLL_DAYS * 86_400);
  await mined(await wallet.writeContract({
    address, abi: clubAbi, functionName: "openPoll", args: [BigInt(club.id), club.poll.question, club.poll.options, closesAt], dataSuffix: DATA_SUFFIX,
  }));
  console.log("club", club.id, club.symbol);
}
