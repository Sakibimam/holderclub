
import { createPublicClient, http, parseAbi } from "viem";
import { base } from "viem/chains";
import { STOCKS, SEMAPHORE } from "../src/lib/chain.ts";
const pub = createPublicClient({ chain: base, transport: http("https://mainnet.base.org") });
const abi = parseAbi(["function totalSupply() view returns (uint256)","function uiMultiplier() view returns (uint256)","function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)","function decimals() view returns (uint8)","function groupCounter() view returns (uint256)"]);
const bn = await pub.getBlockNumber();
for (const [t,{symbol,feed}] of Object.entries(STOCKS)) {
  const r = await pub.multicall({ allowFailure: true, contracts: [
    { address: t as any, abi, functionName: "totalSupply" }, { address: t as any, abi, functionName: "uiMultiplier" }, { address: t as any, abi, functionName: "decimals" },
    { address: feed, abi, functionName: "latestRoundData" }, { address: feed, abi, functionName: "decimals" } ] });
  console.log(symbol, r.map(x => x.status === "success" ? String(x.result) : x.error.shortMessage));
}
console.log("semaphore", await pub.readContract({ address: SEMAPHORE, abi, functionName: "groupCounter" }), bn);
for (const range of [2000n, 10000n, 50000n]) {
  try { const l = await pub.getLogs({ address: SEMAPHORE, fromBlock: bn - range, toBlock: bn }); console.log("range", range, "ok", l.length); } catch (e: any) { console.log("range", range, e.shortMessage, e.details); }
}
