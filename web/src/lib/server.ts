import { createPublicClient, createWalletClient, type Address, type Hex } from "viem";
import { nonceManager, privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { clubAbi, shareAbi } from "./abi";
import { DATA_SUFFIX, HOLDERCLUB, transport } from "./chain";
import { evictionSiblings } from "./zk";

export const pub = createPublicClient({ chain: base, transport: transport() });

function relayer() {
  const key = process.env.RELAYER_PRIVATE_KEY as Hex | undefined;
  if (!key) throw new Error("Relayer key is not configured");
  const account = privateKeyToAccount(key, { nonceManager });
  return { account, wallet: createWalletClient({ account, chain: base, transport: transport() }) };
}

/** Simulates first, so a request that would revert costs no gas, then sends and waits for success. */
export async function send(functionName: "activate" | "evict" | "post" | "claim" | "vote" | "proposePoll", args: readonly unknown[]): Promise<Hex> {
  const { account, wallet } = relayer();
  const call = { account, address: HOLDERCLUB!, abi: clubAbi, functionName, args, dataSuffix: DATA_SUFFIX } as never;
  await pub.simulateContract(call);
  const hash = await wallet.writeContract(call);
  const receipt = await pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Transaction ${hash} reverted`);
  return hash;
}

/** Removes every member of a club whose shares fell below its minimum. */
export async function sweep(clubId: bigint): Promise<Address[]> {
  const evicted: Address[] = [];
  const club = (await pub.readContract({ address: HOLDERCLUB!, abi: clubAbi, functionName: "clubs" }))[Number(clubId)];
  if (!club) throw new Error("No such club");
  const [wallets, commitments] = await pub.readContract({
    address: HOLDERCLUB!, abi: clubAbi, functionName: "roster", args: [clubId],
  });
  const left = [...commitments];
  for (let leaf = 0; leaf < wallets.length; leaf++) {
    if (!left[leaf]) continue;
    const shares = await pub.readContract({ address: club.token, abi: shareAbi, functionName: "balanceOfUI", args: [wallets[leaf]] });
    if (shares >= club.minShares) continue;
    await send("evict", [clubId, wallets[leaf], evictionSiblings(left, leaf)]);
    left[leaf] = 0n;
    evicted.push(wallets[leaf]);
  }
  return evicted;
}
