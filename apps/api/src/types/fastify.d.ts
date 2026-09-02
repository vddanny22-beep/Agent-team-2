import type { AccessTokenPayload } from "../auth/jwt.js";

declare module "fastify" {
  interface FastifyRequest {
    user?: AccessTokenPayload;
  }
}
