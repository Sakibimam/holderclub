import { NextResponse } from "next/server";
import { BaseError, ContractFunctionRevertedError, getAddress, isHex } from "viem";
import { clubAbi, semaphoreAbi } from "@/lib/abi";
import { HOLDERCLUB, SEMAPHORE } from "@/lib/chain";
import { pub, send, sweep } from "@/lib/server";

export const maxDuration = 60;

// Submits member actions from the relayer wallet, so an anonymous proof is never sent by the member's own wallet.
export async function POST(req: Request) {
  try {
    if (!HOLDERCLUB) throw new Error("Contract address is not configured");
    const body = await req.json();

    if (body.kind === "activate") {
      const clubId = BigInt(body.clubId);
      await sweep(clubId);
      return NextResponse.json({ hash: await send("activate", [clubId, getAddress(body.wallet)]) });
    }

    if (!["post", "claim", "vote", "propose"].includes(body.kind)) throw new Error("Unknown action");
    const p = body.proof;
    const proof = {
      merkleTreeDepth: BigInt(p.merkleTreeDepth),
      merkleTreeRoot: BigInt(p.merkleTreeRoot),
      nullifier: BigInt(p.nullifier),
      message: BigInt(p.message),
      scope: BigInt(p.scope),
      points: p.points.map(BigInt),
    };

    let clubId: bigint;
    if (body.kind === "post" || body.kind === "propose") {
      clubId = BigInt(body.clubId);
    } else if (body.kind === "vote") {
      const polls = await pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "polls" });
      const poll = polls[Number(body.pollId)];
      if (!poll) throw new Error("NoSuchPoll");
      clubId = poll.clubId;
    } else {
      const perks = await pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "perks" });
      const perk = perks[Number(body.perkId)];
      if (!perk) throw new Error("No such perk");
      clubId = perk.clubId;
    }

    // Members who sold are removed first, and the proof has to be made against the tree that results.
    await sweep(clubId);
    const clubs = await pub.readContract({ address: HOLDERCLUB, abi: clubAbi, functionName: "clubs" });
    const root = await pub.readContract({
      address: SEMAPHORE, abi: semaphoreAbi, functionName: "getMerkleTreeRoot", args: [clubs[Number(clubId)].groupId],
    });
    if (root !== proof.merkleTreeRoot) {
      return NextResponse.json({ error: "Club membership just changed. Send it again." }, { status: 409 });
    }

    if (body.kind === "post") {
      return NextResponse.json({ hash: await send("post", [clubId, BigInt(body.slot), String(body.text), proof]) });
    }
    if (body.kind === "vote") {
      return NextResponse.json({ hash: await send("vote", [BigInt(body.pollId), BigInt(body.option), proof]) });
    }
    if (body.kind === "propose") {
      const options = (body.options as unknown[]).map(String);
      return NextResponse.json({ hash: await send("proposePoll", [clubId, String(body.question), options, BigInt(body.closesAt), proof]) });
    }
    if (!isHex(body.ticket)) throw new Error("Bad ticket");
    return NextResponse.json({ hash: await send("claim", [BigInt(body.perkId), body.ticket, proof]) });
  } catch (e) {
    const reverted = e instanceof BaseError ? e.walk((x) => x instanceof ContractFunctionRevertedError) : null;
    const error =
      reverted instanceof ContractFunctionRevertedError
        ? (reverted.data?.errorName ?? reverted.shortMessage)
        : e instanceof BaseError ? e.shortMessage : (e as Error).message;
    return NextResponse.json({ error }, { status: 400 });
  }
}
