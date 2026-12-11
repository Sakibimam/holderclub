import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { headline, pct, turnout } from "@/lib/poll";
import { getPoll } from "@/lib/read";

export const alt = "A holder poll result, one anonymous vote per verified member";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 60;

export default async function Image({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const found = await getPoll(id, n);
  if (!found) notFound();
  const { club, poll } = found;
  const cardo = await readFile(join(process.cwd(), "src/fonts/Cardo-Regular.ttf"));
  const title = headline(poll, club.symbol);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#154632", color: "#f4efe2", padding: 56, fontFamily: "Cardo" }}>
        <div style={{ display: "flex", fontSize: title.length > 90 ? 42 : 52, lineHeight: 1.2 }}>{title}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {poll.options.map((option, i) => (
            <div key={i} style={{ display: "flex", position: "relative", justifyContent: "space-between", background: "#0f3527", padding: "12px 24px", fontSize: 30 }}>
              <div style={{ display: "flex", position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct(poll, i)}%`, background: "#8a6f35" }} />
              <span>{option}</span>
              <span>{pct(poll, i)}%</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#d2ac62" }}>
          <span>Holder Club. Holder sentiment.</span>
          <span>{turnout(poll, club.open!.members)}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Cardo", data: cardo, weight: 400 }] },
  );
}
