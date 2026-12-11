import type { Proof } from "./zk";

export async function relay(body: Record<string, unknown> & { proof?: Proof }): Promise<`0x${string}`> {
  const res = await fetch("/api/relay", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
  });
  const out = await res.json();
  if (!res.ok) throw new Error(out.error ?? "The relayer refused the request");
  return out.hash;
}
