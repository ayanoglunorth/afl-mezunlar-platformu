import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ 
  subsets: ["latin", "latin-ext"],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "AFL Mezun Platformu — Mentorluk & Networking",
  description: "Lise öğrencileri ve mezunlarını buluşturan mentorluk ve networking platformu. Üniversite, Erasmus ve kariyer rehberliği.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className={`${spaceGrotesk.className} min-h-[100dvh] antialiased`}>
        {children}
      </body>
    </html>
  );
}
