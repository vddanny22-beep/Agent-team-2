import type { FastifyInstance } from "fastify";
import type { JobStatus, JobUrgency } from "@prisma/client";
import { prisma } from "../../db.js";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { toJobDto } from "../../lib/dto.js";
import { handleDbError, parseBody } from "../../lib/http.js";
import { createJobSchema, updateJobSchema } from "./schemas.js";

/**
 * CRUD van losse jobs — uitsluitend voor planners (handmatige intake, zie §10.3 PLAN.md).
 * "Verwijderen" zet status op `geannuleerd` (soft-delete), zodat een gekoppelde Visit intact blijft.
 */
export async function registerJobRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/jobs", async (request) => {
    const { status, spoedniveau } = request.query as {
      status?: JobStatus;
      spoedniveau?: JobUrgency;
    };
    const jobs = await prisma.job.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(spoedniveau ? { spoedniveau } : {}),
      },
      orderBy: { aangemaaktOp: "desc" },
    });
    return { jobs: jobs.map(toJobDto) };
  });

  app.get("/jobs/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return reply.code(404).send({ error: "Job niet gevonden" });
    return { job: toJobDto(job) };
  });

  app.post("/jobs", async (request, reply) => {
    const data = parseBody(createJobSchema, request.body, reply);
    if (!data) return;
    try {
      let postcode = data.postcode ?? null;
      let adres = data.adres ?? null;
      if (data.klantId && !postcode) {
        const customer = await prisma.customer.findUnique({ where: { id: data.klantId } });
        if (!customer) return reply.code(400).send({ error: "Onbekende klantId" });
        postcode = customer.postcode;
        adres = adres ?? `${customer.straat} ${customer.huisnummer}, ${customer.plaats}`;
      }

      const job = await prisma.job.create({
        data: {
          klantId: data.klantId ?? undefined,
          adres,
          postcode,
          omschrijving: data.omschrijving,
          spoedniveau: data.spoedniveau,
          aangemaaktDoor: request.user!.sub,
        },
      });
      return reply.code(201).send({ job: toJobDto(job) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.patch("/jobs/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updateJobSchema, request.body, reply);
    if (!data) return;
    try {
      const job = await prisma.job.update({
        where: { id },
        data: {
          klantId: data.klantId !== undefined ? data.klantId : undefined,
          adres: data.adres !== undefined ? data.adres : undefined,
          postcode: data.postcode !== undefined ? data.postcode : undefined,
          omschrijving: data.omschrijving,
          spoedniveau: data.spoedniveau,
          status: data.status,
        },
      });
      return { job: toJobDto(job) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.delete("/jobs/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const job = await prisma.job.update({ where: { id }, data: { status: "geannuleerd" } });
      return { job: toJobDto(job) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
