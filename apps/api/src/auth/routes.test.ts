import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Employee } from "@prisma/client";

const mockFindUnique = vi.hoisted(() => vi.fn());
vi.mock("../db.js", () => ({
  prisma: { employee: { findUnique: mockFindUnique } },
}));

const mockVerifyGoogleIdToken = vi.hoisted(() => vi.fn());
vi.mock("./google.js", () => ({
  verifyGoogleIdToken: mockVerifyGoogleIdToken,
}));

const { buildApp } = await import("../app.js");
const { env } = await import("../config/env.js");

function fakeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: "emp-1",
    naam: "Test Medewerker",
    email: "test@bedrijf.nl",
    rol: "planner",
    telefoonnummer: null,
    actief: true,
    dagdoel: 7,
    aangemaaktOp: new Date("2026-01-01"),
    gewijzigdOp: new Date("2026-01-01"),
    ...overrides,
  };
}

describe("POST /auth/google", () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
    mockVerifyGoogleIdToken.mockReset();
    env.jwtAccessSecret = "test-access-secret";
    env.jwtRefreshSecret = "test-refresh-secret";
  });

  it("geeft 400 zonder idToken", async () => {
    const app = buildApp({ logger: false });
    const response = await app.inject({ method: "POST", url: "/auth/google", payload: {} });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("geeft tokens terug voor een bekende, actieve medewerker", async () => {
    mockVerifyGoogleIdToken.mockResolvedValue({
      email: "test@bedrijf.nl",
      naam: "Test Medewerker",
      hostedDomain: "bedrijf.nl",
    });
    mockFindUnique.mockResolvedValue(fakeEmployee());

    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "POST",
      url: "/auth/google",
      payload: { idToken: "geldig-token" },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.accessToken).toBeTypeOf("string");
    expect(body.refreshToken).toBeTypeOf("string");
    expect(body.employee.email).toBe("test@bedrijf.nl");
    await app.close();
  });

  it("weigert een onbekend e-mailadres met 403", async () => {
    mockVerifyGoogleIdToken.mockResolvedValue({
      email: "onbekend@bedrijf.nl",
      naam: "Onbekend",
      hostedDomain: "bedrijf.nl",
    });
    mockFindUnique.mockResolvedValue(null);

    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "POST",
      url: "/auth/google",
      payload: { idToken: "geldig-token" },
    });

    expect(response.statusCode).toBe(403);
    await app.close();
  });

  it("weigert een inactieve medewerker met 403", async () => {
    mockVerifyGoogleIdToken.mockResolvedValue({
      email: "test@bedrijf.nl",
      naam: "Test Medewerker",
      hostedDomain: "bedrijf.nl",
    });
    mockFindUnique.mockResolvedValue(fakeEmployee({ actief: false }));

    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "POST",
      url: "/auth/google",
      payload: { idToken: "geldig-token" },
    });

    expect(response.statusCode).toBe(403);
    await app.close();
  });

  it("geeft 401 als het Google ID-token ongeldig is", async () => {
    const { InvalidGoogleTokenError } = await import("./errors.js");
    mockVerifyGoogleIdToken.mockRejectedValue(new InvalidGoogleTokenError());

    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "POST",
      url: "/auth/google",
      payload: { idToken: "ongeldig-token" },
    });

    expect(response.statusCode).toBe(401);
    await app.close();
  });
});

describe("GET /auth/me", () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
    env.jwtAccessSecret = "test-access-secret";
    env.jwtRefreshSecret = "test-refresh-secret";
  });

  it("geeft 401 zonder Authorization-header", async () => {
    const app = buildApp({ logger: false });
    const response = await app.inject({ method: "GET", url: "/auth/me" });
    expect(response.statusCode).toBe(401);
    await app.close();
  });

  it("geeft het eigen medewerker-profiel terug met een geldig token", async () => {
    const { signAccessToken } = await import("./jwt.js");
    mockFindUnique.mockResolvedValue(fakeEmployee());
    const token = signAccessToken({ sub: "emp-1", email: "test@bedrijf.nl", rol: "planner" });

    const app = buildApp({ logger: false });
    const response = await app.inject({
      method: "GET",
      url: "/auth/me",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().employee.id).toBe("emp-1");
    await app.close();
  });
});
