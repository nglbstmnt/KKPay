import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";
import { hatiMarkPath } from "@/lib/brand";
import "./globals.css";

const displayFont = Bricolage_Grotesque({ subsets: ["latin"], weight: "800", variable: "--font-display" });
const bodyFont = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });
const monoFont = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "KKPay · Walang palibre dito.",
  description: "I-scan ang resibo, hatiin per item o by percent, at kita agad kung sino magbabayad kanino.",
  icons: { icon: hatiMarkPath },
};

export const viewport: Viewport = {
  themeColor: "#17142A",
};

/** Root layout: loads the three brand fonts as CSS variables and wraps every page. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil" className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
