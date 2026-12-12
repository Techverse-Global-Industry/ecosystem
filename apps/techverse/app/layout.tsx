import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import { LocaleProvider, MotionProvider, ServiceWorkerRegistration } from "@techverse/ui";
import { getT } from "../i18n/server.ts";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--tv-font-sans", display: "swap" });
const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--tv-font-display",
  display: "swap",
});
const mono = Geist_Mono({ subsets: ["latin"], variable: "--tv-font-mono", display: "swap" });

const base: Metadata = {
  applicationName: "TechVerse Global",
  icons: {
    icon: [{ url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "TechVerse Global", statusBarStyle: "default" },
  title: { default: "TechVerse Global", template: "%s · TechVerse Global" },
};

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return {
    ...base,
    description: t.meta.description,
    openGraph: { locale: locale === "fr" ? "fr_BJ" : "en_GB" },
  };
}
export const viewport: Viewport = { themeColor: "#05060a", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getT();
  return (
    <html lang={locale} className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-bg text-text">
        <LocaleProvider locale={locale}>
          <MotionProvider>{children}</MotionProvider>
        </LocaleProvider>
        <ServiceWorkerRegistration enabled={process.env.NODE_ENV === "production"} />
      </body>
    </html>
  );
}
