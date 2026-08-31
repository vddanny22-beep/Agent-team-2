import type { FastifyInstance } from "fastify";
import { prisma } from "../../db.js";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { toPostalAreaAssignmentDto } from "../../lib/dto.js";
import { handleDbError, parseBody } from "../../lib/http.js";
import { createPostalAreaSchema, updatePostalAreaSchema } from "./schemas.js";

/** CRUD van postcodegebied-toewijzingen — volledig door de planner beheerd (§5 PLAN.md). */
export async function registerPostalAreaRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/postal-areas", async (request) => {
    const { medewerkerId } = request.query as { medewerkerId?: string };
    const assignments = await prisma.postalAreaAssignment.findMany({
      where: medewerkerId ? { medewerkerId } : undefined,
      orderBy: [{ medewerkerId: "asc" }, { postcodePrefix: "asc" }],
    });
    return { postalAreas: assignments.map(toPostalAreaAssignmentDto) };
  });

  app.post("/postal-areas", async (request, reply) => {
    const data = parseBody(createPostalAreaSchema, request.body, reply);
    if (!data) return;
    try {
      const assignment = await prisma.postalAreaAssignment.create({
        data: {
          medewerkerId: data.medewerkerId,
          postcodePrefix: data.postcodePrefix,
          actiefVanaf: data.actiefVanaf ?? undefined,
          actiefTot: data.actiefTot ?? undefined,
          notitie: data.notitie ?? undefined,
        },
      });
      return reply.code(201).send({ postalArea: toPostalAreaAssignmentDto(assignment) });
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.patch("/postal-areas/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = parseBody(updatePostalAreaSchema, request.body, reply);
    if (!data) return;
    try {
      const assignment = await prisma.postalAreaAssignment.update({ where: { id }, data });
      return { postalArea: toPostalAreaAssignmentDto(assignment) };
    } catch (err) {
      handleDbError(err, reply);
    }
  });

  app.delete("/postal-areas/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      await prisma.postalAreaAssignment.delete({ where: { id } });
      return reply.code(204).send();
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
