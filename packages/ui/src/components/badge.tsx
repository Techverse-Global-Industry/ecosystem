import type { ReactNode } from "react";
import { BadgeCheck, CircleDashed } from "lucide-react";
import { cn } from "../cn.ts";
import type { Locale } from "../i18n/locale.ts";
import { UI_TEXT } from "../i18n/ui-text.ts";

export type Tone = "neutral" | "accent" | "info" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-text-muted border-border",
  accent: "bg-accent-soft text-accent border-transparent",
  info: "bg-info-soft text-info border-transparent",
  success: "bg-success-soft text-success border-transparent",
  warning: "bg-warning-soft text-warning border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
};
const dots: Record<Tone, string> = {
  neutral: "bg-text-subtle",
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function Badge({
  tone = "neutral",
  dot = false,
  icon,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className={cn("size-1.5 rounded-full", dots[tone])} />}
      {icon}
      {children}
    </span>
  );
}

/**
 * Tones for every workflow status in the schema. Apps pass the raw status; the
 * label is humanised. (Keeps status colours identical across products.)
 */
const STATUS_TONES: Record<string, Tone> = {
  // payments / transactions
  DRAFT: "neutral",
  PENDING_VERIFICATION: "warning",
  AWAITING_PROVIDER: "info",
  VERIFIED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
  FAILED: "danger",
  // notifications
  SCHEDULED: "info",
  SENT: "success",
  DELIVERED: "success",
  ADJUSTED: "info",
  // availability
  AVAILABLE: "success",
  UNAVAILABLE: "neutral",
  OCCUPIED: "info",
  // request basket
  SUBMITTED: "info",
  REVIEWING: "info",
  AVAILABILITY_CHECKING: "warning",
  OPTIONS_CONFIRMED: "success",
  PARTIALLY_AVAILABLE: "warning",
  NONE_AVAILABLE: "danger",
  CUSTOMER_CONTACTED: "accent",
  CLOSED: "neutral",
  // events
  APPROVED: "success",
  PUBLISHED: "success",
  ARCHIVED: "neutral",
  // tasks
  BACKLOG: "neutral",
  PLANNED: "info",
  IN_PROGRESS: "accent",
  BLOCKED: "danger",
  REVIEW: "warning",
  COMPLETED: "success",
  // tenancy
  ACTIVE: "success",
  ENDED: "neutral",
  TERMINATED: "danger",
};

export function humanizeStatus(status: string): string {
  const s = status.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"} dot className={className}>
      {label ?? humanizeStatus(status)}
    </Badge>
  );
}

/**
 * Listing source/verification (spec §7–8): verified/direct vs agent-supplied and
 * not independently confirmed. Wording is explicit so customers can tell them apart.
 */
export function VerificationBadge({
  verified,
  className,
  onMedia = false,
  locale = "en",
}: {
  verified: boolean;
  className?: string;
  onMedia?: boolean;
  locale?: Locale;
}) {
  const t = UI_TEXT[locale];
  if (onMedia) {
    return (
      <span
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold backdrop-blur-md",
          verified ? "bg-white/90 text-[#0b5a37]" : "bg-black/55 text-white",
          className,
        )}
      >
        {verified ? (
          <BadgeCheck className="size-3.5" aria-hidden="true" />
        ) : (
          <CircleDashed className="size-3.5" aria-hidden="true" />
        )}
        {verified ? t.verified : t.agentUnconfirmed}
      </span>
    );
  }
  return verified ? (
    <Badge
      tone="success"
      icon={<BadgeCheck className="size-3.5" aria-hidden="true" />}
      className={className}
    >
      {t.verified}
    </Badge>
  ) : (
    <Badge
      tone="warning"
      icon={<CircleDashed className="size-3.5" aria-hidden="true" />}
      className={className}
    >
      {t.agentUnconfirmed}
    </Badge>
  );
}
