import type { MetadataRoute } from "next";

/** Web app manifest (spec §3): lets supported browsers offer Install / Add to Home Screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TechVerse Global",
    short_name: "TechVerse",
    description: "Products, projects, training, events and community from TechVerse Global.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#05060a",
    theme_color: "#05060a",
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
