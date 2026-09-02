import type {
  ContractCandidate,
  DateOnlyString,
  JobCandidate,
  SuggestedVisit,
} from "@service-scheduling/shared";

/**
 * Pure, DB-vrije heuristiek voor een voorgestelde dagindeling (zie §6 PLAN.md). De caller haalt
 * alle kandidaten vooraf op (al gefilterd op de postcodegebieden van de medewerker) en geeft ze
 * hier als platte lijsten mee — dat maakt de functie volledig unit-testbaar zonder database.
 *
 * Volgorde (uitlegbaar, geen VRP/ML):
 *   1. Jobs met spoedniveau "zeer_spoed" — altijd bovenaan.
 *   2. Jobs met spoedniveau "spoed".
 *   3. Achterstallige contractbezoeken (dagen te laat), meest achterstallig eerst.
 *   4. Aanvultier tot dagdoel: normaal-jobs, daarna nog-niet-achterstallige contracten
 *      gesorteerd op "dichtst bij hun volgende verwachte datum".
 * Binnen elke prioriteitsband wordt gegroepeerd op postcode-prefix (eerste 4 tekens) —
 * eenvoudige string-clustering, geen reisafstandberekening.
 */
export interface SuggestDailyScheduleInput {
  /** Datum ("YYYY-MM-DD") waarvoor de suggestie wordt berekend. */
  today: DateOnlyString;
  /** Dagdoel: maximaal aantal voorgestelde bezoeken/jobs (zie §6, standaard 7). */
  dailyTarget: number;
  contractCandidates: ContractCandidate[];
  jobCandidates: JobCandidate[];
}

const POSTCODE_CLUSTER_LENGTH = 4;
/** Grootte (in dagen) van de "redelijke marge" waarbinnen op postcode wordt geclusterd. */
const BAND_SIZE_DAYS = 7;

interface ScoredCandidate {
  suggestion: Omit<SuggestedVisit, "volgordePositie">;
  tier: number;
  /** Kleiner = urgenter/eerder; gebruikt om binnen een tier grof te groeperen vóór clustering. */
  band: number;
  postcode: string;
  /** Tie-breaker binnen dezelfde band/postcodecluster. */
  sortKey: number;
}

function daysBetween(later: DateOnlyString, earlier: DateOnlyString): number {
  const toUtcDayIndex = (iso: DateOnlyString): number => {
    const [year, month, day] = iso.split("-").map(Number);
    return Date.UTC(year, month - 1, day) / 86_400_000;
  };
  return toUtcDayIndex(later) - toUtcDayIndex(earlier);
}

function postcodeCluster(postcode: string): string {
  return postcode.slice(0, POSTCODE_CLUSTER_LENGTH);
}

function daysLabel(days: number): string {
  return `${days} ${days === 1 ? "dag" : "dagen"}`;
}

export function suggestDailySchedule(input: SuggestDailyScheduleInput): SuggestedVisit[] {
  const { today, dailyTarget, contractCandidates, jobCandidates } = input;
  const scored: ScoredCandidate[] = [];

  for (const job of jobCandidates) {
    if (job.spoedniveau === "zeer_spoed") {
      scored.push({
        tier: 0,
        band: 0,
        postcode: job.postcode,
        sortKey: 0,
        suggestion: {
          type: "job",
          contractId: null,
          jobId: job.jobId,
          postcode: job.postcode,
          reden: "Zeer spoedeisende job — altijd bovenaan",
        },
      });
    } else if (job.spoedniveau === "spoed") {
      scored.push({
        tier: 1,
        band: 0,
        postcode: job.postcode,
        sortKey: 0,
        suggestion: {
          type: "job",
          contractId: null,
          jobId: job.jobId,
          postcode: job.postcode,
          reden: "Spoedeisende job",
        },
      });
    }
  }

  for (const contract of contractCandidates) {
    const achterstand = daysBetween(today, contract.volgendeVerwachteDatum);
    if (achterstand > 0) {
      scored.push({
        tier: 2,
        // Negatief zodat oplopend sorteren = meest achterstallige band eerst.
        band: -Math.floor(achterstand / BAND_SIZE_DAYS),
        postcode: contract.postcode,
        sortKey: -achterstand,
        suggestion: {
          type: "contract_bezoek",
          contractId: contract.contractId,
          jobId: null,
          postcode: contract.postcode,
          reden: `Achterstallig contract (${daysLabel(achterstand)} te laat)`,
        },
      });
    }
  }

  // Aanvultier (stap 4 in §6): eerst normaal-jobs, dan contracten die nog niet achterstallig
  // zijn maar wel het dichtst bij hun volgende verwachte datum zitten.
  for (const job of jobCandidates) {
    if (job.spoedniveau === "normaal") {
      scored.push({
        tier: 3,
        band: -1, // altijd vóór de nog-niet-achterstallige contracten (band >= 0) in deze tier
        postcode: job.postcode,
        sortKey: 0,
        suggestion: {
          type: "job",
          contractId: null,
          jobId: job.jobId,
          postcode: job.postcode,
          reden: "Openstaande job (normaal, vult dagdoel aan)",
        },
      });
    }
  }
  for (const contract of contractCandidates) {
    const achterstand = daysBetween(today, contract.volgendeVerwachteDatum);
    if (achterstand <= 0) {
      const dagenTotVerwacht = -achterstand;
      scored.push({
        tier: 3,
        band: Math.floor(dagenTotVerwacht / BAND_SIZE_DAYS),
        postcode: contract.postcode,
        sortKey: dagenTotVerwacht,
        suggestion: {
          type: "contract_bezoek",
          contractId: contract.contractId,
          jobId: null,
          postcode: contract.postcode,
          reden: `Nog niet achterstallig, vult dagdoel aan (over ${daysLabel(dagenTotVerwacht)})`,
        },
      });
    }
  }

  scored.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.band !== b.band) return a.band - b.band;
    const clusterOrder = postcodeCluster(a.postcode).localeCompare(postcodeCluster(b.postcode));
    if (clusterOrder !== 0) return clusterOrder;
    return a.sortKey - b.sortKey;
  });

  return scored.slice(0, Math.max(0, dailyTarget)).map((item, index) => ({
    ...item.suggestion,
    volgordePositie: index + 1,
  }));
}
