import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@techverse/ui";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--tv-font-sans", display: "swap" });
const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--tv-font-display",
  display: "swap",
});
const mono = Geist_Mono({ subsets: ["latin"], variable: "--tv-font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "TechVerse Global", template: "%s · TechVerse Global" },
  description: "TechVerse Global: products, projects, training, events and community.",
};
export const viewport: Viewport = { themeColor: "#05060a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-bg text-text">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
