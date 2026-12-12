import type { Messages } from "../../i18n/messages.ts";

export const NAV: { href: string; key: keyof Messages["nav"] }[] = [
  { href: "/projects", key: "projects" },
  { href: "/products", key: "products" },
  { href: "/training", key: "training" },
  { href: "/events", key: "events" },
  { href: "/community", key: "community" },
  { href: "/about", key: "about" },
];
