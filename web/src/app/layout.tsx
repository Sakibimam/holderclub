import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", style: ["normal", "italic"] });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Holder Club · private clubs for tokenized stock holders on Base",
  description: "Prove you hold TSLAc, NVDAc or AAPLc once, then post and claim perks as one anonymous member, with zero knowledge proofs on Base.",
};
export const viewport: Viewport = { themeColor: "#0f2a22" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Providers>
          <div className="shell">
            <Header />
            {children}
            <footer>
              Membership grants club benefits. It carries no voting, ownership or company rights. Not available to persons in the United States.
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
