"use client";
import { useLocale } from "../i18n/provider.tsx";
import type { Locale } from "../i18n/locale.ts";
import { Badge, STATUS_TONES, humanizeStatus } from "./badge.tsx";

/** Workflow status labels in both languages (D-068). Unknown statuses are humanised. */
export const STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    DRAFT: "Draft",
    PENDING_VERIFICATION: "Pending verification",
    AWAITING_PROVIDER: "Awaiting provider",
    VERIFIED: "Verified",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
    FAILED: "Failed",
    SCHEDULED: "Scheduled",
    SENT: "Sent",
    DELIVERED: "Delivered",
    ADJUSTED: "Adjusted",
    AVAILABLE: "Available",
    UNAVAILABLE: "Unavailable",
    OCCUPIED: "Occupied",
    SUBMITTED: "Submitted",
    REVIEWING: "Reviewing",
    AVAILABILITY_CHECKING: "Availability checking",
    OPTIONS_CONFIRMED: "Options confirmed",
    PARTIALLY_AVAILABLE: "Partially available",
    NONE_AVAILABLE: "None available",
    CUSTOMER_CONTACTED: "Customer contacted",
    CLOSED: "Closed",
    APPROVED: "Approved",
    PUBLISHED: "Published",
    ARCHIVED: "Archived",
    BACKLOG: "Backlog",
    PLANNED: "Planned",
    IN_PROGRESS: "In progress",
    BLOCKED: "Blocked",
    REVIEW: "Review",
    COMPLETED: "Completed",
    ACTIVE: "Active",
    ENDED: "Ended",
    TERMINATED: "Terminated",
    UNDER_REVIEW: "Under review",
    PENDING_PAYMENT: "Awaiting payment",
    PAID: "Paid",
    UNCONFIRMED: "Unconfirmed",
  },
  fr: {
    DRAFT: "Brouillon",
    PENDING_VERIFICATION: "En attente de vérification",
    AWAITING_PROVIDER: "En attente du prestataire",
    VERIFIED: "Vérifié",
    REJECTED: "Refusé",
    CANCELLED: "Annulé",
    FAILED: "Échoué",
    SCHEDULED: "Programmé",
    SENT: "Envoyé",
    DELIVERED: "Remis",
    ADJUSTED: "Corrigé",
    AVAILABLE: "Disponible",
    UNAVAILABLE: "Indisponible",
    OCCUPIED: "Occupé",
    SUBMITTED: "Envoyé",
    REVIEWING: "En examen",
    AVAILABILITY_CHECKING: "Vérification de disponibilité",
    OPTIONS_CONFIRMED: "Options confirmées",
    PARTIALLY_AVAILABLE: "Partiellement disponible",
    NONE_AVAILABLE: "Rien de disponible",
    CUSTOMER_CONTACTED: "Client contacté",
    CLOSED: "Clôturé",
    APPROVED: "Approuvé",
    PUBLISHED: "Publié",
    ARCHIVED: "Archivé",
    BACKLOG: "En réserve",
    PLANNED: "Planifié",
    IN_PROGRESS: "En cours",
    BLOCKED: "Bloqué",
    REVIEW: "À relire",
    COMPLETED: "Terminé",
    ACTIVE: "Active",
    ENDED: "Terminée",
    TERMINATED: "Résiliée",
    UNDER_REVIEW: "En examen",
    PENDING_PAYMENT: "En attente de paiement",
    PAID: "Payé",
    UNCONFIRMED: "Non confirmé",
  },
};

/** A coloured status pill in the visitor's language. Pass `label` to override the wording. */
export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const locale = useLocale();
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"} dot className={className}>
      {label ?? STATUS_LABELS[locale][status] ?? humanizeStatus(status)}
    </Badge>
  );
}
