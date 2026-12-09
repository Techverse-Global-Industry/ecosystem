import Image from "next/image";

export function Brand() {
  return (
    <a href="/" className="flex items-center gap-2.5" aria-label="TechVerse Global home">
      <Image
        src="/assets/brand/techverse-emblem.png"
        alt=""
        width={480}
        height={428}
        className="h-9 w-auto"
        priority
      />
      <span className="font-display text-lg font-semibold">TechVerse Global</span>
    </a>
  );
}
