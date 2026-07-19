import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Akhisar Fen Lisesi Mezun Platformu — Mentorluk & Networking",
  description: "Lise öğrencileri ve mezunlarını buluşturan mentorluk ve networking platformu. Üniversite, Erasmus ve kariyer rehberliği.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-[100dvh] antialiased">
        {children}
      </body>
    </html>
  );
}
