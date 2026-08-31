import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Integratietests delen één Postgres-testdatabase (zie test/helpers.ts cleanDatabase());
    // bestanden mogen daarom niet parallel draaien om race conditions te voorkomen.
    fileParallelism: false,
    env: {
      // Losstaande testdatabase (zie README voor opzet); alleen gebruikt door
      // integratietests die echt tegen Postgres/Prisma draaien (src/modules/**).
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://postgres:postgres@localhost:5432/servicescheduling_test",
      JWT_ACCESS_SECRET: "test-access-secret",
      JWT_REFRESH_SECRET: "test-refresh-secret",
    },
  },
});
