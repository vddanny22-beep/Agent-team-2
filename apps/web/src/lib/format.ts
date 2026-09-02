import type {
  ContractFrequency,
  ContractStatus,
  JobStatus,
  JobUrgency,
  VisitStatus,
} from "@service-scheduling/shared";

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("nl-NL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatFrequency(f: ContractFrequency): string {
  return `${f}x per jaar`;
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  actief: "Actief",
  gepauzeerd: "Gepauzeerd",
  beeindigd: "Beëindigd",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  open: "Open",
  ingepland: "Ingepland",
  afgerond: "Afgerond",
  geannuleerd: "Geannuleerd",
};

export const JOB_URGENCY_LABELS: Record<JobUrgency, string> = {
  normaal: "Normaal",
  spoed: "Spoed",
  zeer_spoed: "Zeer spoed",
};

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  gepland: "Gepland",
  in_uitvoering: "In uitvoering",
  afgerond: "Afgerond",
  niet_afgerond: "Niet afgerond",
  geannuleerd: "Geannuleerd",
};
