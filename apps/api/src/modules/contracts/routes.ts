import type { FastifyInstance } from "fastify";
import type { ContractStatus } from "@prisma/client";
import { prisma } from "../../db.js";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { toContractDto } from "../../lib/dto.js";
import { handleDbError, parseBody } from "../../lib/http.js";
import { frequencyFromNumber, frequencyToNumber } from "../../lib/frequency.js";
import { computeVolgendeVerwachteDatum } from "../../lib/contract.js";
import { createContractSchema, updateContractSchema } from "./schemas.js";

/**
 * CRUD van contracten — uitsluitend voor planners. "Verwijderen" zet status op `beeindigd`
 * (soft-delete) zodat de bezoekgeschiedenis (Visit-records) behouden blijft.
 */
export async function registerContractRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/contracts", async (request) => {
    const { customerId, status } = request.query as {
      customerId?: string;
      status?: ContractStatus;
    };
    const contracts = await prisma.contract.findMany({
      where: {
        ...(customerId ? { customerId } : {}),
        ...(status ? { status } : {}),
      },
      orderBy: { volgendeVerwachteDatum: "asc" },
    });
    return { contracts: contracts.map(toContractDto) };
  });

  app.get("/contracts/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const contract = await prisma.contract.findUnique({ where: { id } });
    if (!contract) return reply.code(404).send({ error: "Contract niet gevonden" });
    return { contract: toContractDto(contract) };
  });

  app.post("/contracts", async (request, reply) => {
    const data = parseBody(createContractSchema, request.body, reply);
    if (!data) return;
    try {
      const startdatum = new Date(data.startdatum);
      const laatsteBezoekDatum = data.laatsteBezoekDatum ? new Date(data.laatsteBezoekDatum) : null;
      const volgendeVerwachteDatum = computeVolgendeVerwachteDatum(
        data.frequentie,
        laatsteBezoekDatum,
        startdatum,
      );
      const contract = await prisma.contract.create({
        data: {
          customerId: data.customerId,
          frequentie: frequencyFromNumber(data.frequentie),
          startdatum,
          einddatum: data.einddatum ? new Date(data.einddatum) : undefined,
          status: data.status,
          laatsteBezoekDatum: laatsteBezoekDatum ?? undefined,
          volgendeVerwachteDatum,
          notities: data.notities ?? undefined,
        },
      });
      return reply.code(201).send({ contract: toContractDto(contract) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.patch("/contracts/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updateContractSchema, request.body, reply);
    if (!data) return;
    try {
      const existing = await prisma.contract.findUnique({ where: { id } });
      if (!existing) return reply.code(404).send({ error: "Contract niet gevonden" });

      const frequentie = data.frequentie ?? undefined;
      const laatsteBezoekDatum =
        data.laatsteBezoekDatum !== undefined
          ? data.laatsteBezoekDatum
            ? new Date(data.laatsteBezoekDatum)
            : null
          : existing.laatsteBezoekDatum;
      const startdatum = data.startdatum ? new Date(data.startdatum) : existing.startdatum;

      // Herbereken volgendeVerwachteDatum als frequentie of laatste bezoek wijzigt.
      const needsRecalculation =
        data.frequentie !== undefined || data.laatsteBezoekDatum !== undefined;
      const volgendeVerwachteDatum = needsRecalculation
        ? computeVolgendeVerwachteDatum(
            frequentie ?? frequencyToNumber(existing.frequentie),
            laatsteBezoekDatum,
            startdatum,
          )
        : undefined;

      const contract = await prisma.contract.update({
        where: { id },
        data: {
          frequentie: data.frequentie ? frequencyFromNumber(data.frequentie) : undefined,
          startdatum: data.startdatum ? startdatum : undefined,
          einddatum:
            data.einddatum !== undefined
              ? data.einddatum
                ? new Date(data.einddatum)
                : null
              : undefined,
          status: data.status,
          laatsteBezoekDatum:
            data.laatsteBezoekDatum !== undefined ? laatsteBezoekDatum : undefined,
          volgendeVerwachteDatum,
          notities: data.notities !== undefined ? data.notities : undefined,
        },
      });
      return { contract: toContractDto(contract) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.delete("/contracts/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const contract = await prisma.contract.update({
        where: { id },
        data: { status: "beeindigd" },
      });
      return { contract: toContractDto(contract) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
