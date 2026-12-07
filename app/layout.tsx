import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ArchiveBanner } from "@/components/archive-banner";
import { DisclaimerBanner } from "@/components/disclaimer-banner";
import { CaptureModeToggle } from "@/components/capture-mode-toggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Predictor Mundial 2026 | IA",
  description:
    "Así predijo la IA el Mundial 2026: probabilidades de resultado, goles, tarjetas, goleadores y córners de cada partido, frente a lo que pasó de verdad.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`dark ${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="antialiased">
        <ArchiveBanner />
        <DisclaimerBanner />
        <SiteHeader />
        {children}
        <CaptureModeToggle />
      </body>
    </html>
  );
}
