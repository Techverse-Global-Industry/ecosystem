/**
 * Shared TechVerse design language (spacing, radii, type, motion). Product
 * palettes are layered on top per app. Filled out in Checkpoint 2.
 */
export const motion = {
  duration: { instant: 0.12, fast: 0.2, base: 0.32, slow: 0.6, cinematic: 1.1 },
  ease: { standard: [0.2, 0, 0, 1], emphasized: [0.3, 0, 0, 1], exit: [0.4, 0, 1, 1] },
} as const;

export const radii = { sm: 6, md: 10, lg: 16, xl: 24, pill: 999 } as const;
