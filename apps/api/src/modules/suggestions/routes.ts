import type { FastifyInstance } from "fastify";
import { requireAuth, requireRole } from "../../auth/middleware.js";
import { handleDbError, parseQuery } from "../../lib/http.js";
import { suggestionsQuerySchema } from "./schemas.js";
import { buildSuggestions } from "./service.js";

/**
 * GET /suggestions?employeeId=&datum= — genereert een voorgestelde dagindeling (§6/§9 stap 6
 * PLAN.md). Creëert bewust geen Visit-records; de planner accepteert/past aan en slaat pas
 * daarna op via de bestaande /visits-endpoints (§9 stap 8, suggestie-flow).
 */
export async function registerSuggestionRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.addHook("preHandler", requireRole("planner"));

  app.get("/suggestions", async (request, reply) => {
    const query = parseQuery(suggestionsQuerySchema, request.query, reply);
    if (!query) return;

    try {
      const result = await buildSuggestions(query.employeeId, query.datum);
      return result;
    } catch (err) {
      handleDbError(err, reply);
    }
  });
}
