import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Holder Club. The club knows you hold. It never learns which one you are.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const cardo = await readFile(join(process.cwd(), "src/fonts/Cardo-Regular.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#154632", color: "#f4efe2", padding: 72, fontFamily: "Cardo" }}>
        <div style={{ display: "flex", fontSize: 36, color: "#d2ac62" }}>Holder Club</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, lineHeight: 1.12 }}>
          <span>The club knows you hold.</span>
          <span style={{ color: "#d2ac62" }}>It never learns which one you are.</span>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {["TSLAc", "NVDAc", "AAPLc"].map((s) => (
            <div key={s} style={{ display: "flex", background: "#d2ac62", color: "#17231d", fontSize: 38, padding: "14px 40px", letterSpacing: 4 }}>{s}</div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Cardo", data: cardo, weight: 400 }] },
  );
}
