// Deploys HolderClub and opens the TSLAc, NVDAc and AAPLc clubs with one perk each.
//   node scripts/deploy.mts            reads DEPLOYER_PRIVATE_KEY, RPC_URL and NEXT_PUBLIC_BUILDER_CODE
// Build the artifact first: forge build (in ../contracts).
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, formatEther, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { clubAbi } from "../src/lib/abi.ts";
import { DATA_SUFFIX, SEMAPHORE, STOCKS } from "../src/lib/chain.ts";

const MIN_SHARES = 1_000_000n; // 0.01 share
const SEATS = 25n;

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

let clubId = 0n;
for (const [token, { symbol }] of Object.entries(STOCKS)) {
  await mined(await wallet.writeContract({
    address, abi: clubAbi, functionName: "createClub", args: [token as Hex, MIN_SHARES, `${symbol} Holders Club`], dataSuffix: DATA_SUFFIX,
  }));
  await mined(await wallet.writeContract({
    address, abi: clubAbi, functionName: "addPerk", args: [clubId, SEATS, `Seat at the ${symbol} holders research session`], dataSuffix: DATA_SUFFIX,
  }));
  console.log("club", clubId, symbol);
  clubId++;
}
