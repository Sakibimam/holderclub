import type { Metadata, Viewport } from "next";
import { Cardo, Hanken_Grotesk } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const display = Cardo({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-display" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL("https://holderclub.vercel.app"),
  title: { default: "Holder Club. Private clubs for tokenized stock holders on Base", template: "%s · Holder Club" },
  description: "Show your TSLAc, NVDAc or AAPLc shares at the door once. Then vote, post and claim perks as one of the members, with no wallet attached.",
  openGraph: { siteName: "Holder Club", type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0f3527" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
