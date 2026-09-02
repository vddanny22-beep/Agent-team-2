import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../db.js";
import { toEmployeeDto } from "../lib/dto.js";
import { verifyGoogleIdToken } from "./google.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "./jwt.js";
import {
  AuthConfigError,
  DomainNotAllowedError,
  InvalidGoogleTokenError,
  UnknownEmployeeError,
} from "./errors.js";
import { requireAuth } from "./middleware.js";

const googleLoginSchema = z.object({
  idToken: z.string().min(1, "idToken is verplicht"),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, "refreshToken is verplicht"),
});

const testLoginSchema = z.object({
  email: z.email(),
});

async function issueSession(employee: {
  id: string;
  email: string;
  rol: "planner" | "medewerker";
}) {
  const accessToken = signAccessToken({
    sub: employee.id,
    email: employee.email,
    rol: employee.rol,
  });
  const refreshToken = signRefreshToken({ sub: employee.id });
  return { accessToken, refreshToken };
}

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.post("/auth/google", async (request, reply) => {
    const parsed = googleLoginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Ongeldige aanvraag", details: parsed.error.issues });
    }

    try {
      const identity = await verifyGoogleIdToken(parsed.data.idToken);

      const employee = await prisma.employee.findUnique({ where: { email: identity.email } });
      if (!employee || !employee.actief) {
        throw new UnknownEmployeeError();
      }

      const { accessToken, refreshToken } = await issueSession(employee);
      return reply.send({ accessToken, refreshToken, employee: toEmployeeDto(employee) });
    } catch (err) {
      return handleAuthError(err, reply);
    }
  });

  app.post("/auth/refresh", async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Ongeldige aanvraag", details: parsed.error.issues });
    }

    try {
      const payload = verifyRefreshToken(parsed.data.refreshToken);
      const employee = await prisma.employee.findUnique({ where: { id: payload.sub } });
      if (!employee || !employee.actief) {
        throw new UnknownEmployeeError();
      }

      const { accessToken, refreshToken } = await issueSession(employee);
      return reply.send({ accessToken, refreshToken });
    } catch (err) {
      return handleAuthError(err, reply);
    }
  });

  app.get("/auth/me", { preHandler: requireAuth }, async (request, reply) => {
    const employee = await prisma.employee.findUnique({ where: { id: request.user!.sub } });
    if (!employee) {
      return reply.code(404).send({ error: "Medewerker niet gevonden" });
    }
    return reply.send({ employee: toEmployeeDto(employee) });
  });

  // Alleen geregistreerd als E2E_TEST_LOGIN=true én NODE_ENV !== "production" (zie config/env.ts).
  // Slaat de Google-verificatie over zodat Playwright-smoketests kunnen inloggen zonder echte
  // Google-credentials. Bestaat in productiebuilds simpelweg niet als route.
  if (env.e2eTestLoginEnabled) {
    app.post("/auth/test-login", async (request, reply) => {
      const parsed = testLoginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: "Ongeldige aanvraag", details: parsed.error.issues });
      }

      const employee = await prisma.employee.findUnique({ where: { email: parsed.data.email } });
      if (!employee || !employee.actief) {
        return reply.code(403).send({ error: "Geen medewerker-account bekend voor dit e-mailadres" });
      }

      try {
        const { accessToken, refreshToken } = await issueSession(employee);
        return reply.send({ accessToken, refreshToken, employee: toEmployeeDto(employee) });
      } catch (err) {
        return handleAuthError(err, reply);
      }
    });
  }
}

function handleAuthError(err: unknown, reply: import("fastify").FastifyReply) {
  if (err instanceof AuthConfigError) {
    reply.log.error(err, "Auth-configuratie ontbreekt");
    return reply
      .code(500)
      .send({ error: "Login is momenteel niet beschikbaar (configuratiefout)" });
  }
  if (err instanceof DomainNotAllowedError) {
    return reply.code(403).send({ error: err.message });
  }
  if (err instanceof UnknownEmployeeError) {
    return reply.code(403).send({ error: err.message });
  }
  if (err instanceof InvalidGoogleTokenError) {
    return reply.code(401).send({ error: err.message });
  }
  // Ongeldig/verlopen JWT bij /auth/refresh.
  if (err instanceof Error && err.name === "JsonWebTokenError") {
    return reply.code(401).send({ error: "Sessie ongeldig" });
  }
  if (err instanceof Error && err.name === "TokenExpiredError") {
    return reply.code(401).send({ error: "Sessie verlopen, log opnieuw in" });
  }
  reply.log.error(err, "Onverwachte fout bij authenticatie");
  return reply.code(500).send({ error: "Interne fout bij authenticatie" });
}
