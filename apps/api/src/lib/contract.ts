import type { ContractFrequency } from "@service-scheduling/shared";
import { intervalDaysForFrequency } from "./frequency.js";

/**
 * Berekent de volgende verwachte bezoekdatum op basis van het laatste bezoek (of, als er nog
 * geen bezoek is geweest, de startdatum) plus het interval dat volgt uit de frequentie.
 */
export function computeVolgendeVerwachteDatum(
  frequentie: ContractFrequency,
  laatsteBezoekDatum: Date | null,
  startdatum: Date,
): Date {
  const basis = laatsteBezoekDatum ?? startdatum;
  const interval = intervalDaysForFrequency(frequentie);
  const result = new Date(basis);
  result.setDate(result.getDate() + interval);
  return result;
}
