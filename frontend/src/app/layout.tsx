import type { Metadata, Viewport } from "next";
import {
  Inter,
  Noto_Sans_Malayalam,
  Noto_Sans_Tamil,
  Sora,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"] });
const malayalam = Noto_Sans_Malayalam({
  variable: "--font-malayalam",
  subsets: ["malayalam"],
});

export const metadata: Metadata = {
  title: "Pesu Code",
  description:
    "Learn DSA by talking it through, in the Indian language you think in.",
};

export const viewport: Viewport = { themeColor: "#0f1222" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sora.variable} ${tamil.variable} ${malayalam.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
