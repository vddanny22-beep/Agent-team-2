import { ContractFrequency as PrismaContractFrequency } from "@prisma/client";
import type { ContractFrequency } from "@service-scheduling/shared";

/**
 * Prisma-enumwaarden (bv. "F4") kunnen niet met een cijfer beginnen, dus de database gebruikt
 * "F"-geprefixte varianten. Deze helpers vertalen naar/van het numerieke type dat in
 * packages/shared en de rest van de applicatie wordt gebruikt.
 */
const FREQUENCY_TO_NUMBER: Record<PrismaContractFrequency, ContractFrequency> = {
  F4: 4,
  F6: 6,
  F8: 8,
  F12: 12,
  F26: 26,
  F52: 52,
};

const NUMBER_TO_FREQUENCY: Record<ContractFrequency, PrismaContractFrequency> = {
  4: "F4",
  6: "F6",
  8: "F8",
  12: "F12",
  26: "F26",
  52: "F52",
};

export function frequencyToNumber(value: PrismaContractFrequency): ContractFrequency {
  return FREQUENCY_TO_NUMBER[value];
}

export function frequencyFromNumber(value: ContractFrequency): PrismaContractFrequency {
  return NUMBER_TO_FREQUENCY[value];
}

/** Interval in dagen tussen bezoeken, afgeleid van de jaarlijkse frequentie. */
export function intervalDaysForFrequency(value: ContractFrequency): number {
  return Math.round(365 / value);
}
