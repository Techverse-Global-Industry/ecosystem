/**
 * Honest poster for a listing that has no photos yet. We never stand in a
 * neighbourhood photo for a property. Benin palette, simple roofline art.
 */
const palettes = [
  ["#efe3cf", "#b4532a"],
  ["#e2efe9", "#1f6b4a"],
  ["#dff0f2", "#1a7f8e"],
  ["#e7e7fa", "#12129e"],
] as const;

export function ListingPlaceholder({ seed, label }: { seed: string; label: string }) {
  const n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  const [bg, ink] = palettes[n % palettes.length]!;
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-3"
      style={{ background: `radial-gradient(120% 90% at 20% 10%, #fff 0%, ${bg} 55%)` }}
    >
      <svg viewBox="0 0 120 64" className="w-28" aria-hidden="true">
        <path
          d="M6 58h108M18 58V34l22-18 22 18v24M62 58V28l20-14 20 14v30M30 58V44h12v14M74 58V42h10v16"
          fill="none"
          stroke={ink}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="96" cy="12" r="5" fill={ink} opacity="0.35" />
      </svg>
      <span
        className="rounded-full bg-white/70 px-3 py-1 text-xs font-medium"
        style={{ color: ink }}
      >
        {label}
      </span>
    </div>
  );
}
