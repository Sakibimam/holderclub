import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getNote } from "@/lib/read";
import { notFound } from "next/navigation";

export const alt = "A note from one of the members of a holder club";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 60;

export default async function Image({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const found = await getNote(id, n);
  if (!found) notFound();
  const { club, note } = found;
  const cardo = await readFile(join(process.cwd(), "src/fonts/Cardo-Regular.ttf"));
  const members = club.open!.members;
  const text = note.text.length > 220 ? note.text.slice(0, 217) + "..." : note.text;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#154632", color: "#f4efe2", padding: 64, fontFamily: "Cardo" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#d2ac62" }}>A {club.symbol} holder wrote</div>
        <div style={{ display: "flex", background: "#fbf6ea", color: "#17231d", padding: "48px 56px", fontSize: text.length > 110 ? 40 : 54, lineHeight: 1.3 }}>{text}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
          <span>Holder Club</span>
          <span>{members === 1 ? "1 member" : `${members} members`}</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Cardo", data: cardo, weight: 400 }] },
  );
}
