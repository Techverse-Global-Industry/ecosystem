"use client";
import { useState } from "react";
import { BedDouble } from "lucide-react";
import { StatusBadge, cn } from "@techverse/ui";
import { sampleRooms } from "./fixtures.ts";

type RoomStatus = "AVAILABLE" | "OCCUPIED" | "UNAVAILABLE";

/** Mini Service Apartment inventory with instant status changes (spec §11). Admin view. */
export function RoomInventory() {
  const [rooms, setRooms] = useState(
    sampleRooms.map((r) => ({ ...r, status: r.status as RoomStatus })),
  );
  const set = (code: string, status: RoomStatus) =>
    setRooms((rs) => rs.map((r) => (r.code === code ? { ...r, status } : r)));
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {rooms.map((r) => (
        <div
          key={r.code}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <BedDouble className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold">{r.name}</p>
                <p className="font-mono text-2xs text-text-subtle">{r.code}</p>
              </div>
            </div>
            <StatusBadge status={r.status} />
          </div>
          <div
            role="radiogroup"
            aria-label={`${r.name} status`}
            className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1"
          >
            {(["AVAILABLE", "OCCUPIED", "UNAVAILABLE"] as const).map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={r.status === s}
                type="button"
                onClick={() => set(r.code, s)}
                className={cn(
                  "h-11 rounded-lg text-xs font-medium transition-colors",
                  r.status === s
                    ? "bg-surface text-text shadow-sm"
                    : "text-text-muted hover:text-text",
                )}
              >
                {s === "AVAILABLE" ? "Available" : s === "OCCUPIED" ? "Occupied" : "Closed"}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
