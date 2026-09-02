import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { env } from "../config/env.js";
import { buildApp } from "../app.js";
import { cleanDatabase, createTestEmployee } from "../test/helpers.js";

describe("POST /auth/test-login", () => {
  const originalFlag = env.e2eTestLoginEnabled;

  afterEach(async () => {
    env.e2eTestLoginEnabled = originalFlag;
    await cleanDatabase();
  });

  it("bestaat niet (404) als de flag uit staat", async () => {
    env.e2eTestLoginEnabled = false;
    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "POST",
      url: "/auth/test-login",
      payload: { email: "iemand@test.plaagexpert.nl" },
    });
    expect(response.statusCode).toBe(404);
    await app.close();
  });

  describe("met de flag aan", () => {
    beforeEach(() => {
      env.e2eTestLoginEnabled = true;
      env.jwtAccessSecret = "test-access-secret";
      env.jwtRefreshSecret = "test-refresh-secret";
    });

    it("geeft tokens terug voor een bekende medewerker, zonder Google-verificatie", async () => {
      const { employee } = await createTestEmployee("planner");
      const app = buildApp({ logger: false });
      const response = await app.inject({
        method: "POST",
        url: "/auth/test-login",
        payload: { email: employee.email },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().accessToken).toBeTypeOf("string");
      await app.close();
    });

    it("weigert een onbekend e-mailadres", async () => {
      const app = buildApp({ logger: false });
      const response = await app.inject({
        method: "POST",
        url: "/auth/test-login",
        payload: { email: "onbekend@test.plaagexpert.nl" },
      });
      expect(response.statusCode).toBe(403);
      await app.close();
    });
  });
});
