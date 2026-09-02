// Laadt apps/api/.env in process.env (overschrijft nooit al aanwezige env-vars, bv. van
// Playwright's webServer-config of een echte deploy-omgeving). Alleen nodig voor het
// server-entrypoint; testbestanden krijgen hun env via vitest.config.ts.
import "dotenv/config";
import { buildApp } from "./app.js";

const app = buildApp();

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "0.0.0.0";

app
  .listen({ port, host })
  .then(() => app.log.info(`API luistert op http://${host}:${port}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
