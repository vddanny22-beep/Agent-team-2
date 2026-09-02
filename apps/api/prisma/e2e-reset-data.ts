/**
 * Wist alleen de transactionele data (visits/jobs/contracts/customers) van de E2E-database,
 * zonder de medewerkers/postcodegebied uit e2e-seed.ts opnieuw aan te maken. Gebruikt door
 * Playwright's spec-bestanden om onderling onafhankelijk te blijven zonder de volledige
 * (tragere) seed opnieuw te draaien.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.visit.deleteMany();
  await prisma.job.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.customer.deleteMany();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
