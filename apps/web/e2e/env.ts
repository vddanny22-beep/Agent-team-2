/** Gedeelde configuratie voor de Playwright-smoketests (apps/web/e2e). */

export const API_URL = process.env.E2E_API_URL ?? "http://localhost:3011";
export const WEB_URL = process.env.E2E_WEB_URL ?? "http://localhost:5183";
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/servicescheduling_e2e";

export const E2E_PLANNER_EMAIL = "e2e.planner@test.plaagexpert.nl";
export const E2E_MEDEWERKER_EMAIL = "e2e.medewerker@test.plaagexpert.nl";
export const E2E_POSTCODE_PREFIX = "9";
