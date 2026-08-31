import type { FastifyInstance } from "fastify";
import { prisma } from "../../db.js";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { toCustomerDto } from "../../lib/dto.js";
import { handleDbError, parseBody } from "../../lib/http.js";
import { createCustomerSchema, updateCustomerSchema } from "./schemas.js";

/**
 * CRUD van klanten — uitsluitend voor planners. "Verwijderen" is een soft-delete (actief=false)
 * zodat contract-/bezoekgeschiedenis behouden blijft.
 */
export async function registerCustomerRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/customers", async (request) => {
    const { search, includeInactief } = request.query as {
      search?: string;
      includeInactief?: string;
    };
    const customers = await prisma.customer.findMany({
      where: {
        ...(includeInactief === "true" ? {} : { actief: true }),
        ...(search
          ? {
              OR: [
                { naam: { contains: search, mode: "insensitive" } },
                { postcode: { contains: search, mode: "insensitive" } },
                { plaats: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { naam: "asc" },
    });
    return { customers: customers.map(toCustomerDto) };
  });

  app.get("/customers/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) return reply.code(404).send({ error: "Klant niet gevonden" });
    return { customer: toCustomerDto(customer) };
  });

  app.post("/customers", async (request, reply) => {
    const data = parseBody(createCustomerSchema, request.body, reply);
    if (!data) return;
    try {
      const customer = await prisma.customer.create({ data });
      return reply.code(201).send({ customer: toCustomerDto(customer) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.patch("/customers/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updateCustomerSchema, request.body, reply);
    if (!data) return;
    try {
      const customer = await prisma.customer.update({ where: { id }, data });
      return { customer: toCustomerDto(customer) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.delete("/customers/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const customer = await prisma.customer.update({ where: { id }, data: { actief: false } });
      return { customer: toCustomerDto(customer) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
