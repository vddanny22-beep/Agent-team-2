/**
 * Minimale, deterministische seed voor de Playwright E2E-smoketests (apps/web/e2e). Maakt alleen
 * de twee accounts + één postcodegebied aan die nodig zijn om in te loggen (via de
 * /auth/test-login-bypass, zie apps/api/src/auth/routes.ts); klanten/contracten/jobs/visits
 * worden door de tests zelf via de API aangemaakt zodat de flows end-to-end getest worden.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const E2E_PLANNER_EMAIL = "e2e.planner@test.plaagexpert.nl";
export const E2E_MEDEWERKER_EMAIL = "e2e.medewerker@test.plaagexpert.nl";
/** Postcode-prefix die door alle E2E-tests wordt gebruikt voor nieuw aangemaakte klanten/jobs. */
export const E2E_POSTCODE_PREFIX = "9";

async function main() {
  await prisma.visit.deleteMany();
  await prisma.job.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.postalAreaAssignment.deleteMany();
  await prisma.employee.deleteMany();

  const planner = await prisma.employee.create({
    data: { naam: "E2E Planner", email: E2E_PLANNER_EMAIL, rol: "planner" },
  });
  const medewerker = await prisma.employee.create({
    data: { naam: "E2E Medewerker", email: E2E_MEDEWERKER_EMAIL, rol: "medewerker", dagdoel: 5 },
  });
  await prisma.postalAreaAssignment.create({
    data: {
      medewerkerId: medewerker.id,
      postcodePrefix: E2E_POSTCODE_PREFIX,
      actiefVanaf: new Date("2020-01-01"),
    },
  });

  console.log("E2E-seed klaar:", { plannerId: planner.id, medewerkerId: medewerker.id });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
