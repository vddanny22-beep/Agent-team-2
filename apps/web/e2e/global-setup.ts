import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { E2E_DATABASE_URL } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

/**
 * Reset + seed de losstaande E2E-database vóór de testrun (zie apps/api/prisma/e2e-seed.ts).
 * Draait als losstaand proces zodat de Prisma-client van apps/api tegen de juiste
 * (E2E-)DATABASE_URL connect, onafhankelijk van wat in apps/api/.env staat.
 */
export default function globalSetup(): void {
  execFileSync("npm", ["run", "e2e:seed", "-w", "apps/api"], {
    cwd: repoRoot,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    stdio: "inherit",
  });
}
