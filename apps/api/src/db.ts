import { PrismaClient } from "@prisma/client";

/**
 * Eén gedeelde Prisma-client-instantie voor de hele app (voorkomt te veel open
 * database-connecties, met name relevant bij hot-reload tijdens development).
 */
export const prisma = new PrismaClient();
