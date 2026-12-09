import { cn } from "@techverse/ui";
import { unitStatusAction } from "../../server/actions/admin.ts";

/** One-tap room status (spec §11). Plain forms: works without JavaScript too. */
export function RoomSwitch({
  unitId,
  propertyId,
  current,
}: {
  unitId: string;
  propertyId: string;
  current: string;
}) {
  return (
    <div
      role="group"
      aria-label="Room status"
      className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1"
    >
      {(["AVAILABLE", "OCCUPIED", "UNAVAILABLE"] as const).map((s) => (
        <form key={s} action={unitStatusAction.bind(null, unitId, propertyId, s)}>
          <button
            type="submit"
            aria-pressed={current === s}
            className={cn(
              "h-11 w-full rounded-lg text-xs font-medium",
              current === s ? "bg-surface text-text shadow-sm" : "text-text-muted hover:text-text",
            )}
          >
            {s === "AVAILABLE" ? "Available" : s === "OCCUPIED" ? "Occupied" : "Closed"}
          </button>
        </form>
      ))}
    </div>
  );
}
