import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL("https://aflmezunlar.org"),
  title: "AFL Mezun Platformu — Mentorluk & Networking",
  description: "Lise öğrencileri ve mezunlarını buluşturan mentorluk ve networking platformu. Üniversite, Erasmus ve kariyer rehberliği.",
  openGraph: {
    title: "AFL Mezun Platformu",
    description: "Lise öğrencileri ve mezunlarını buluşturan mentorluk ve networking platformu.",
    url: "https://aflmezunlar.org", // Kendi domaininiz ile değiştirin
    siteName: "AFL Mezun Platformu",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AFL Mezun Platformu",
    description: "Lise öğrencileri ve mezunlarını buluşturan mentorluk ve networking platformu.",
  },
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
