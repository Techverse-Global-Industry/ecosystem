import Image from "next/image";

export function Brand() {
  return (
    <a
      href="/"
      className="flex items-center gap-2.5 text-accent-strong"
      aria-label="TG Housing home"
    >
      <Image
        src="/assets/brand/tg-housing-mark-blue.png"
        alt=""
        width={492}
        height={180}
        className="h-7 w-auto"
        priority
      />
      <span className="font-display text-lg font-bold">TG Housing</span>
    </a>
  );
}
