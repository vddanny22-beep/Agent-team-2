import Fastify, { type FastifyBaseLogger } from "fastify";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./auth/routes.js";

export interface BuildAppOptions {
  logger?: boolean | FastifyBaseLogger;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? true });

  app.register(cors, { origin: true });

  app.get("/health", async () => ({ status: "ok" }));

  app.register(registerAuthRoutes);

  return app;
}
