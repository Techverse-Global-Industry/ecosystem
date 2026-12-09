import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our custom theme scales so they resolve conflicts correctly.
const merge = extendTailwindMerge({
  extend: {
    theme: { text: ["2xs", "display-sm", "display", "display-lg"] },
  },
});

/** Join class names; later classes override conflicting earlier ones (e.g. `px-0` beats `px-5`). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return merge(parts.filter(Boolean).join(" "));
}
