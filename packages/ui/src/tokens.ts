/**
 * Shared TechVerse design language for JavaScript (motion). CSS tokens live in
 * styles.css; product palettes in themes/*.css.
 */
export const motionTokens = {
  duration: { instant: 0.12, fast: 0.2, base: 0.32, slow: 0.6, cinematic: 1.1 },
  ease: {
    standard: [0.2, 0, 0, 1] as const,
    emphasized: [0.3, 0, 0, 1] as const,
    exit: [0.4, 0, 1, 1] as const,
  },
  /** Spring for small UI feedback (buttons, toggles). */
  spring: { type: "spring", stiffness: 420, damping: 32, mass: 0.8 } as const,
} as const;

export const radii = { xs: 4, sm: 6, md: 10, lg: 16, xl: 24, "2xl": 32 } as const;

/** Minimum touch target in CSS px (WCAG 2.5.5 / spec §35). */
export const MIN_TOUCH_TARGET = 44;
