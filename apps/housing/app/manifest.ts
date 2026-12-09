import type { MetadataRoute } from "next";

/** Web app manifest (spec §3): lets supported browsers offer Install / Add to Home Screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TG Housing",
    short_name: "TG Housing",
    description: "Find verified homes, rooms and land in Benin, and manage your tenancy.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#fbf8f3",
    theme_color: "#090985",
    lang: "en",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
