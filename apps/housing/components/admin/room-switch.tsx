import { getT } from "../../i18n/server.ts";
import { cn } from "@techverse/ui";
import { unitStatusAction } from "../../server/actions/admin.ts";

/** One-tap room status (spec §11). Plain forms: works without JavaScript too. */
export async function RoomSwitch({
  unitId,
  propertyId,
  current,
}: {
  unitId: string;
  propertyId: string;
  current: string;
}) {
  const a = (await getT()).t.admin;
  return (
    <div
      role="group"
      aria-label={a.roomStatus}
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
            {s === "AVAILABLE" ? a.available : s === "OCCUPIED" ? a.occupied : a.closed}
          </button>
        </form>
      ))}
    </div>
  );
}
