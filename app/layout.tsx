import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Wordcare Client Portal", template: "%s · Wordcare Client Portal" },
  description:
    "Track your study, immigration and visit visa applications with Wordcare Immigration & Education, Lahore.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://portal.wordcares.com"),
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#102C50" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
