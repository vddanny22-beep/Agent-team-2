import type { FastifyReply, FastifyRequest } from "fastify";
import type { EmployeeRole } from "@service-scheduling/shared";
import { verifyAccessToken } from "./jwt.js";

/** Vereist een geldig access-token (Authorization: Bearer <token>); vult request.user. */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

  if (!token) {
    return reply.code(401).send({ error: "Niet ingelogd" });
  }

  try {
    request.user = verifyAccessToken(token);
  } catch {
    return reply.code(401).send({ error: "Sessie ongeldig of verlopen" });
  }
}

/** Rolcontrole-middleware: gebruik ná requireAuth in de preHandler-keten. */
export function requireRole(...roles: EmployeeRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      return reply.code(401).send({ error: "Niet ingelogd" });
    }
    if (!roles.includes(request.user.rol)) {
      return reply.code(403).send({ error: "Onvoldoende rechten voor deze actie" });
    }
  };
}
