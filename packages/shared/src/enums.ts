/**
 * Enums die gedeeld worden tussen apps/api (Prisma-schema, §5 PLAN.md) en apps/web.
 * Als plain string-literal-unions gehouden (niet Prisma-gegenereerd) zodat packages/shared
 * geen afhankelijkheid heeft op de Prisma-client.
 */

export const EMPLOYEE_ROLES = ["planner", "medewerker"] as const;
export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number];

export const CONTRACT_FREQUENCIES = [4, 6, 8, 12, 26, 52] as const;
export type ContractFrequency = (typeof CONTRACT_FREQUENCIES)[number];

export const CONTRACT_STATUSES = ["actief", "gepauzeerd", "beeindigd"] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const JOB_URGENCIES = ["normaal", "spoed", "zeer_spoed"] as const;
export type JobUrgency = (typeof JOB_URGENCIES)[number];

export const JOB_STATUSES = ["open", "ingepland", "afgerond", "geannuleerd"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_SOURCES = ["email"] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

export const VISIT_TYPES = ["contract_bezoek", "job"] as const;
export type VisitType = (typeof VISIT_TYPES)[number];

export const VISIT_STATUSES = [
  "gepland",
  "in_uitvoering",
  "afgerond",
  "niet_afgerond",
  "geannuleerd",
] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

/** Standaard dagdoel (aantal bezoeken/jobs per medewerker per dag) — zie §6 PLAN.md. */
export const DEFAULT_DAILY_TARGET = 7;
