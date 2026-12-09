import Image from "next/image";

export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <Image
        src="/assets/brand/techverse-emblem.png"
        alt=""
        width={480}
        height={428}
        className="h-8 w-auto"
        priority
      />
      <span className="leading-tight">
        <span className="block text-base font-semibold">TG Management</span>
        <span className="block text-xs text-text-subtle">Internal · authorised admins only</span>
      </span>
    </span>
  );
}
