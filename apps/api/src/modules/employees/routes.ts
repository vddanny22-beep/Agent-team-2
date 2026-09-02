import type { FastifyInstance } from "fastify";
import { prisma } from "../../db.js";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { toEmployeeDto } from "../../lib/dto.js";
import { handleDbError, parseBody } from "../../lib/http.js";
import { createEmployeeSchema, updateEmployeeSchema } from "./schemas.js";

/**
 * Beheer van medewerkers — uitsluitend voor planners (zie §2 PLAN.md). "Verwijderen" is bewust
 * een soft-delete (actief=false): medewerkers blijven historisch gekoppeld aan jobs/visits.
 */
export async function registerEmployeeRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/employees", async (request) => {
    const includeInactief =
      (request.query as { includeInactief?: string }).includeInactief === "true";
    const employees = await prisma.employee.findMany({
      where: includeInactief ? undefined : { actief: true },
      orderBy: { naam: "asc" },
    });
    return { employees: employees.map(toEmployeeDto) };
  });

  app.get("/employees/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const employee = await prisma.employee.findUnique({ where: { id } });
    if (!employee) return reply.code(404).send({ error: "Medewerker niet gevonden" });
    return { employee: toEmployeeDto(employee) };
  });

  app.post("/employees", async (request, reply) => {
    const data = parseBody(createEmployeeSchema, request.body, reply);
    if (!data) return;
    try {
      const employee = await prisma.employee.create({ data });
      return reply.code(201).send({ employee: toEmployeeDto(employee) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.patch("/employees/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updateEmployeeSchema, request.body, reply);
    if (!data) return;
    try {
      const employee = await prisma.employee.update({ where: { id }, data });
      return { employee: toEmployeeDto(employee) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.delete("/employees/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const employee = await prisma.employee.update({ where: { id }, data: { actief: false } });
      return { employee: toEmployeeDto(employee) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
