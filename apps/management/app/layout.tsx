import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { LocaleProvider, MotionProvider, ServiceWorkerRegistration } from "@techverse/ui";
import { getT } from "../i18n/server.ts";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--tv-font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--tv-font-mono", display: "swap" });

export const metadata: Metadata = {
  applicationName: "TG Management",
  icons: {
    icon: [{ url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "TG Management", statusBarStyle: "default" },
  title: { default: "TG Management", template: "%s · TG Management" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0b0c0f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getT();
  return (
    <html
      lang={locale}
      data-mode="dark"
      className={`${sans.variable} ${mono.variable}`}
      style={{ ["--tv-font-display" as string]: "var(--tv-font-sans)" }}
    >
      <body className="min-h-dvh bg-bg text-text">
        <LocaleProvider locale={locale}>
          <MotionProvider>{children}</MotionProvider>
        </LocaleProvider>
        <ServiceWorkerRegistration enabled={process.env.NODE_ENV === "production"} />
      </body>
    </html>
  );
}
