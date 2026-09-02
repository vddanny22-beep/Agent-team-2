import type { Prisma, PrismaClient } from "@prisma/client";
import { frequencyToNumber } from "../../lib/frequency.js";
import { computeVolgendeVerwachteDatum } from "../../lib/contract.js";

type Tx = Prisma.TransactionClient | PrismaClient;

/** Bij het inplannen van een job-Visit: markeer de job als ingepland. */
export async function markJobIngepland(tx: Tx, jobId: string): Promise<void> {
  await tx.job.update({ where: { id: jobId }, data: { status: "ingepland" } });
}

/** Bij het verwijderen/annuleren van een geplande job-Visit: job weer beschikbaar maken. */
export async function markJobOpen(tx: Tx, jobId: string): Promise<void> {
  await tx.job.update({ where: { id: jobId }, data: { status: "open" } });
}

/** Bij het afronden van een job-Visit. */
export async function markJobAfgerond(tx: Tx, jobId: string): Promise<void> {
  await tx.job.update({ where: { id: jobId }, data: { status: "afgerond" } });
}

/**
 * Bij het afronden van een contractbezoek: werk het cache-veld laatsteBezoekDatum bij en
 * herbereken volgendeVerwachteDatum (zie §5 PLAN.md).
 */
export async function completeContractVisit(
  tx: Tx,
  contractId: string,
  geplandeDatum: Date,
): Promise<void> {
  const contract = await tx.contract.findUniqueOrThrow({ where: { id: contractId } });
  const volgendeVerwachteDatum = computeVolgendeVerwachteDatum(
    frequencyToNumber(contract.frequentie),
    geplandeDatum,
    contract.startdatum,
  );
  await tx.contract.update({
    where: { id: contractId },
    data: { laatsteBezoekDatum: geplandeDatum, volgendeVerwachteDatum },
  });
}

export const visitDetailInclude = {
  contract: { include: { customer: true } },
  job: { include: { klant: true } },
} satisfies Prisma.VisitInclude;
