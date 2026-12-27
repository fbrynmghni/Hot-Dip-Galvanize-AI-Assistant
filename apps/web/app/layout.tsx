import type { Metadata } from "next";
import { Inter, Jersey_10, JetBrains_Mono, VT323 } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "./components/site-header";
import { SiteFooter } from "./components/site-footer";

// Judul: huruf pixel. Dipilih karena C/O dan Z/2 mudah dibedakan ("AS/NZS",
// "ISO 9223"). Teks panjang tetap Inter supaya artikel enak dibaca.
const jersey = Jersey_10({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

// Label, tombol, menu, dan input: huruf terminal, sama dengan QMS Copilot.
const vt323 = VT323({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: "400",
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-data",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GalvaAI",
  description:
    "Knowledge hub dan AI assistant untuk hot dip galvanizing (batch / after-fabrication).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${jersey.variable} ${vt323.variable} ${inter.variable} ${jetbrainsMono.variable} antialiased flex min-h-screen flex-col`}
      >
        <SiteHeader />
        <div className="flex-1 flex flex-col">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
