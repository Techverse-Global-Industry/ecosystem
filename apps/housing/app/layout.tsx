import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@techverse/ui";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--tv-font-sans", display: "swap" });
const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--tv-font-display",
  display: "swap",
});
const mono = Geist_Mono({ subsets: ["latin"], variable: "--tv-font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TG Housing", template: "%s · TG Housing" },
  description: "Find verified homes, rooms and land in Benin with TG Housing.",
};
export const viewport: Viewport = { themeColor: "#090985", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-bg text-text">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
