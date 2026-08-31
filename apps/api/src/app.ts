import Fastify, { type FastifyBaseLogger } from "fastify";
import cors from "@fastify/cors";
import { registerAuthRoutes } from "./auth/routes.js";
import { registerEmployeeRoutes } from "./modules/employees/routes.js";
import { registerPostalAreaRoutes } from "./modules/postal-areas/routes.js";
import { registerCustomerRoutes } from "./modules/customers/routes.js";
import { registerContractRoutes } from "./modules/contracts/routes.js";
import { registerJobRoutes } from "./modules/jobs/routes.js";
import { registerVisitRoutes } from "./modules/visits/routes.js";
import { registerSuggestionRoutes } from "./modules/suggestions/routes.js";

export interface BuildAppOptions {
  logger?: boolean | FastifyBaseLogger;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? true });

  app.register(cors, { origin: true });

  app.get("/health", async () => ({ status: "ok" }));

  app.register(registerAuthRoutes);
  app.register(registerEmployeeRoutes);
  app.register(registerPostalAreaRoutes);
  app.register(registerCustomerRoutes);
  app.register(registerContractRoutes);
  app.register(registerJobRoutes);
  app.register(registerVisitRoutes);
  app.register(registerSuggestionRoutes);

  return app;
}
