import type { ContractCandidate, JobCandidate, SuggestedVisit } from "@service-scheduling/shared";
import { prisma } from "../../db.js";
import { suggestDailySchedule } from "../../suggestions/suggestDailySchedule.js";

export interface SuggestedVisitDetail extends SuggestedVisit {
  klantNaam: string | null;
  adres: string | null;
  /** Jobomschrijving, of contract-notities/type-behandeling — zie §7 PLAN.md (planner moet
   * kunnen zien wát er wordt voorgesteld, niet alleen de reden/prioriteit). */
  omschrijving: string | null;
}

export interface SuggestionsResult {
  datum: string;
  dailyTarget: number;
  matchedPrefixes: string[];
  suggestions: SuggestedVisitDetail[];
}

function matchesAnyPrefix(postcode: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => postcode.startsWith(prefix));
}

async function getActivePostalPrefixes(employeeId: string, datum: string): Promise<string[]> {
  const date = new Date(datum);
  const assignments = await prisma.postalAreaAssignment.findMany({
    where: {
      medewerkerId: employeeId,
      actiefVanaf: { lte: date },
      OR: [{ actiefTot: null }, { actiefTot: { gte: date } }],
    },
  });
  return assignments.map((a) => a.postcodePrefix);
}

/**
 * Haalt kandidaten op uit de database, filtert op de postcodegebieden van de medewerker, roept
 * de pure suggestDailySchedule() aan en verrijkt het resultaat met klantnaam/adres voor de UI
 * (§9 stap 6 PLAN.md). De heuristiek zelf blijft DB-vrij en los testbaar.
 */
export async function buildSuggestions(
  employeeId: string,
  datum: string,
): Promise<SuggestionsResult> {
  const employee = await prisma.employee.findUniqueOrThrow({ where: { id: employeeId } });
  const prefixes = await getActivePostalPrefixes(employeeId, datum);

  const [contracts, jobs] = await Promise.all([
    prisma.contract.findMany({
      where: {
        status: "actief",
        volgendeVerwachteDatum: { not: null },
        // Alleen nog niet (actief) ingeplande contracten — zie §6 PLAN.md.
        visits: { none: { status: { in: ["gepland", "in_uitvoering"] } } },
      },
      include: { customer: true },
    }),
    prisma.job.findMany({
      where: { status: "open" },
      include: { klant: true },
    }),
  ]);

  const matchingContracts = contracts.filter((c) =>
    matchesAnyPrefix(c.customer.postcode, prefixes),
  );
  const matchingJobs = jobs.filter((j) => j.postcode && matchesAnyPrefix(j.postcode, prefixes));

  const contractCandidates: ContractCandidate[] = matchingContracts.map((c) => ({
    kind: "contract",
    contractId: c.id,
    customerId: c.customerId,
    postcode: c.customer.postcode,
    volgendeVerwachteDatum: c.volgendeVerwachteDatum!.toISOString().slice(0, 10),
  }));
  const jobCandidates: JobCandidate[] = matchingJobs.map((j) => ({
    kind: "job",
    jobId: j.id,
    customerId: j.klantId,
    postcode: j.postcode!,
    spoedniveau: j.spoedniveau,
  }));

  const suggestions = suggestDailySchedule({
    today: datum,
    dailyTarget: employee.dagdoel,
    contractCandidates,
    jobCandidates,
  });

  const contractById = new Map(matchingContracts.map((c) => [c.id, c]));
  const jobById = new Map(matchingJobs.map((j) => [j.id, j]));

  const enriched: SuggestedVisitDetail[] = suggestions.map((suggestion) => {
    if (suggestion.type === "contract_bezoek" && suggestion.contractId) {
      const contract = contractById.get(suggestion.contractId);
      const customer = contract?.customer;
      return {
        ...suggestion,
        klantNaam: customer?.naam ?? null,
        adres: customer ? `${customer.straat} ${customer.huisnummer}, ${customer.plaats}` : null,
        omschrijving: contract?.notities ?? null,
      };
    }
    if (suggestion.type === "job" && suggestion.jobId) {
      const job = jobById.get(suggestion.jobId);
      const customer = job?.klant;
      return {
        ...suggestion,
        klantNaam: customer?.naam ?? null,
        adres: customer
          ? `${customer.straat} ${customer.huisnummer}, ${customer.plaats}`
          : (job?.adres ?? null),
        omschrijving: job?.omschrijving ?? null,
      };
    }
    return { ...suggestion, klantNaam: null, adres: null, omschrijving: null };
  });

  return {
    datum,
    dailyTarget: employee.dagdoel,
    matchedPrefixes: prefixes,
    suggestions: enriched,
  };
}
