import type { FastifyInstance, FastifyRequest } from "fastify";
import { prisma } from "../../db.js";
import { requireAuth } from "../../auth/middleware.js";
import { toVisitDetailDto } from "../../lib/dto.js";
import { handleDbError, parseBody, parseQuery } from "../../lib/http.js";
import {
  completeContractVisit,
  markJobAfgerond,
  markJobIngepland,
  markJobOpen,
  visitDetailInclude,
} from "./service.js";
import {
  createVisitSchema,
  listVisitsQuerySchema,
  mineQuerySchema,
  reorderVisitsSchema,
  rescheduleVisitSchema,
  updateVisitStatusSchema,
  upcomingQuerySchema,
} from "./schemas.js";

function isPlanner(request: FastifyRequest): boolean {
  return request.user?.rol === "planner";
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysToIsoDate(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function registerVisitRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  // Planbord: alle bezoeken, evt. gefilterd — uitsluitend voor de planner.
  app.get("/visits", async (request, reply) => {
    if (!isPlanner(request)) return reply.code(403).send({ error: "Onvoldoende rechten" });
    const query = parseQuery(listVisitsQuerySchema, request.query, reply);
    if (!query) return;

    const dateFilter = query.datum
      ? { equals: new Date(query.datum) }
      : query.van || query.tot
        ? {
            ...(query.van ? { gte: new Date(query.van) } : {}),
            ...(query.tot ? { lte: new Date(query.tot) } : {}),
          }
        : undefined;

    const visits = await prisma.visit.findMany({
      where: {
        ...(query.medewerkerId ? { medewerkerId: query.medewerkerId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(dateFilter ? { geplandeDatum: dateFilter } : {}),
      },
      include: visitDetailInclude,
      orderBy: [{ geplandeDatum: "asc" }, { volgordePositie: "asc" }],
    });
    return { visits: visits.map(toVisitDetailDto) };
  });

  // "Mijn dag": ingelogde medewerker (of planner) ziet enkel de eigen planning voor één datum.
  app.get("/visits/mine", async (request, reply) => {
    const query = parseQuery(mineQuerySchema, request.query, reply);
    if (!query) return;
    const datum = query.datum ?? today();

    const visits = await prisma.visit.findMany({
      where: { medewerkerId: request.user!.sub, geplandeDatum: new Date(datum) },
      include: visitDetailInclude,
      orderBy: { volgordePositie: "asc" },
    });
    return { datum, visits: visits.map(toVisitDetailDto) };
  });

  // "Komende dagen": read-only overzicht van de eigen toekomstige planning.
  app.get("/visits/upcoming", async (request, reply) => {
    const query = parseQuery(upcomingQuerySchema, request.query, reply);
    if (!query) return;
    const vanaf = query.vanaf ?? today();
    const dagen = query.dagen ?? 14;
    const tot = addDaysToIsoDate(vanaf, dagen);

    const visits = await prisma.visit.findMany({
      where: {
        medewerkerId: request.user!.sub,
        geplandeDatum: { gte: new Date(vanaf), lte: new Date(tot) },
      },
      include: visitDetailInclude,
      orderBy: [{ geplandeDatum: "asc" }, { volgordePositie: "asc" }],
    });
    return { vanaf, tot, visits: visits.map(toVisitDetailDto) };
  });

  // Aanmaken/inplannen van een Visit — uitsluitend de planner.
  app.post("/visits", async (request, reply) => {
    if (!isPlanner(request)) return reply.code(403).send({ error: "Onvoldoende rechten" });
    const data = parseBody(createVisitSchema, request.body, reply);
    if (!data) return;

    try {
      if (data.type === "job" && data.jobId) {
        const job = await prisma.job.findUnique({ where: { id: data.jobId } });
        if (!job) return reply.code(400).send({ error: "Onbekende jobId" });
        if (job.status !== "open") {
          return reply.code(409).send({ error: "Job is al ingepland, afgerond of geannuleerd" });
        }
      }

      const geplandeDatum = new Date(data.geplandeDatum);
      const volgordePositie =
        data.volgordePositie ??
        ((
          await prisma.visit.aggregate({
            where: { medewerkerId: data.medewerkerId, geplandeDatum },
            _max: { volgordePositie: true },
          })
        )._max.volgordePositie ?? 0) + 1;

      const visit = await prisma.$transaction(async (tx) => {
        const created = await tx.visit.create({
          data: {
            type: data.type,
            contractId: data.contractId ?? undefined,
            jobId: data.jobId ?? undefined,
            medewerkerId: data.medewerkerId,
            geplandeDatum,
            volgordePositie,
            aangemaaktDoor: request.user!.sub,
          },
          include: visitDetailInclude,
        });
        if (data.type === "job" && data.jobId) {
          await markJobIngepland(tx, data.jobId);
        }
        return created;
      });

      return reply.code(201).send({ visit: toVisitDetailDto(visit) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  // Herplannen (dag/medewerker wijzigen) — uitsluitend de planner.
  app.patch("/visits/:id", async (request, reply) => {
    if (!isPlanner(request)) return reply.code(403).send({ error: "Onvoldoende rechten" });
    const { id } = request.params as { id: string };
    const data = parseBody(rescheduleVisitSchema, request.body, reply);
    if (!data) return;

    try {
      const visit = await prisma.visit.update({
        where: { id },
        data: {
          medewerkerId: data.medewerkerId,
          geplandeDatum: data.geplandeDatum ? new Date(data.geplandeDatum) : undefined,
          volgordePositie: data.volgordePositie,
        },
        include: visitDetailInclude,
      });
      return { visit: toVisitDetailDto(visit) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  // Volgorde binnen een dag herschikken — planner voor iedereen, medewerker enkel voor zichzelf.
  app.patch("/visits/reorder", async (request, reply) => {
    const data = parseBody(reorderVisitsSchema, request.body, reply);
    if (!data) return;
    if (!isPlanner(request) && request.user!.sub !== data.medewerkerId) {
      return reply.code(403).send({ error: "Je kunt alleen je eigen dag herordenen" });
    }

    try {
      await prisma.$transaction(
        data.orderedVisitIds.map((visitId, index) =>
          prisma.visit.update({
            where: {
              id: visitId,
              medewerkerId: data.medewerkerId,
              geplandeDatum: new Date(data.geplandeDatum),
            },
            data: { volgordePositie: index + 1 },
          }),
        ),
      );
      const visits = await prisma.visit.findMany({
        where: { medewerkerId: data.medewerkerId, geplandeDatum: new Date(data.geplandeDatum) },
        include: visitDetailInclude,
        orderBy: { volgordePositie: "asc" },
      });
      return { visits: visits.map(toVisitDetailDto) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  // Status wijzigen (afronden/niet afronden + reden) — planner voor iedereen, medewerker enkel
  // voor eigen bezoeken.
  app.patch("/visits/:id/status", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updateVisitStatusSchema, request.body, reply);
    if (!data) return;

    try {
      const existing = await prisma.visit.findUnique({ where: { id } });
      if (!existing) return reply.code(404).send({ error: "Bezoek niet gevonden" });
      if (!isPlanner(request) && existing.medewerkerId !== request.user!.sub) {
        return reply.code(403).send({ error: "Dit is niet jouw bezoek" });
      }

      const visit = await prisma.$transaction(async (tx) => {
        const updated = await tx.visit.update({
          where: { id },
          data: {
            status: data.status,
            redenNietAfgerond: data.status === "niet_afgerond" ? data.redenNietAfgerond : null,
          },
          include: visitDetailInclude,
        });

        if (data.status === "afgerond") {
          if (updated.type === "contract_bezoek" && updated.contractId) {
            await completeContractVisit(tx, updated.contractId, updated.geplandeDatum);
          }
          if (updated.type === "job" && updated.jobId) {
            await markJobAfgerond(tx, updated.jobId);
          }
        }
        if (data.status === "geannuleerd" && updated.type === "job" && updated.jobId) {
          await markJobOpen(tx, updated.jobId);
        }

        return updated;
      });

      return { visit: toVisitDetailDto(visit) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  // Bezoek uit de planning halen — uitsluitend de planner. Gekoppelde job wordt weer "open".
  app.delete("/visits/:id", async (request, reply) => {
    if (!isPlanner(request)) return reply.code(403).send({ error: "Onvoldoende rechten" });
    const { id } = request.params as { id: string };

    try {
      await prisma.$transaction(async (tx) => {
        const visit = await tx.visit.findUniqueOrThrow({ where: { id } });
        if (visit.type === "job" && visit.jobId) {
          await markJobOpen(tx, visit.jobId);
        }
        await tx.visit.delete({ where: { id } });
      });
      return reply.code(204).send();
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
