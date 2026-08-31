/**
 * Testhulpmiddelen voor integratietests die echt tegen Postgres/Prisma draaien
 * (zie vitest.config.ts voor de test-DATABASE_URL). Alleen gebruikt in *.test.ts.
 */
import { prisma } from "../db.js";
import { signAccessToken } from "../auth/jwt.js";
import type { EmployeeRole } from "@service-scheduling/shared";

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

export async function createTestEmployee(rol: EmployeeRole = "planner") {
  const employee = await prisma.employee.create({
    data: {
      naam: `Test ${rol} ${counter}`,
      email: `${unique(rol)}@test.plaagexpert.nl`,
      rol,
    },
  });
  const token = signAccessToken({ sub: employee.id, email: employee.email, rol: employee.rol });
  return { employee, token };
}

export async function cleanDatabase(): Promise<void> {
  await prisma.visit.deleteMany();
  await prisma.job.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.postalAreaAssignment.deleteMany();
  await prisma.employee.deleteMany();
}
