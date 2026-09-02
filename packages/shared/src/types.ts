import type {
  ContractFrequency,
  ContractStatus,
  EmployeeRole,
  JobSource,
  JobStatus,
  JobUrgency,
  VisitStatus,
  VisitType,
} from "./enums.js";

/** ISO-8601 date-only string (bv. "2026-08-31"). */
export type DateOnlyString = string;
/** ISO-8601 datetime string. */
export type DateTimeString = string;

export interface Employee {
  id: string;
  naam: string;
  email: string;
  rol: EmployeeRole;
  telefoonnummer: string | null;
  actief: boolean;
  dagdoel: number;
  aangemaaktOp: DateTimeString;
  gewijzigdOp: DateTimeString;
}

export interface PostalAreaAssignment {
  id: string;
  medewerkerId: string;
  postcodePrefix: string;
  actiefVanaf: DateOnlyString;
  actiefTot: DateOnlyString | null;
  notitie: string | null;
}

export interface Customer {
  id: string;
  naam: string;
  straat: string;
  huisnummer: string;
  postcode: string;
  plaats: string;
  contactpersoon: string | null;
  telefoonnummer: string | null;
  email: string | null;
  notities: string | null;
  actief: boolean;
}

export interface Contract {
  id: string;
  customerId: string;
  frequentie: ContractFrequency;
  startdatum: DateOnlyString;
  einddatum: DateOnlyString | null;
  status: ContractStatus;
  laatsteBezoekDatum: DateOnlyString | null;
  volgendeVerwachteDatum: DateOnlyString | null;
  notities: string | null;
}

export interface Job {
  id: string;
  klantId: string | null;
  adres: string | null;
  postcode: string | null;
  omschrijving: string;
  spoedniveau: JobUrgency;
  status: JobStatus;
  bron: JobSource;
  aangemaaktDoor: string;
  aangemaaktOp: DateTimeString;
}

export interface Visit {
  id: string;
  type: VisitType;
  contractId: string | null;
  jobId: string | null;
  medewerkerId: string;
  geplandeDatum: DateOnlyString;
  volgordePositie: number;
  status: VisitStatus;
  redenNietAfgerond: string | null;
  aangemaaktDoor: string;
  aangemaaktOp: DateTimeString;
  gewijzigdOp: DateTimeString;
}

/** Kandidaat-invoer voor de suggestie-heuristiek (zie §6 PLAN.md). Los van de database. */
export interface ContractCandidate {
  kind: "contract";
  contractId: string;
  customerId: string;
  postcode: string;
  volgendeVerwachteDatum: DateOnlyString;
}

export interface JobCandidate {
  kind: "job";
  jobId: string;
  customerId: string | null;
  postcode: string;
  spoedniveau: JobUrgency;
}

export type SuggestionCandidate = ContractCandidate | JobCandidate;

/** Eén regel in het voorstel dat suggestDailySchedule() teruggeeft. */
export interface SuggestedVisit {
  volgordePositie: number;
  type: VisitType;
  contractId: string | null;
  jobId: string | null;
  postcode: string;
  reden: string;
}

/**
 * Visit met de gegevens die een medewerker nodig heeft om het bezoek uit te voeren
 * (klantnaam/adres/omschrijving), zodat de "mijn dag"-view geen aparte lookups nodig heeft.
 */
export interface VisitDetail extends Visit {
  klantNaam: string | null;
  adres: string | null;
  postcode: string | null;
  omschrijving: string | null;
  spoedniveau: JobUrgency | null;
  contractFrequentie: ContractFrequency | null;
}
