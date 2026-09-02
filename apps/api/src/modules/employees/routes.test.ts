import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("Employee-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  it("weigert toegang zonder token", async () => {
    const response = await app.inject({ method: "GET", url: "/employees" });
    expect(response.statusCode).toBe(401);
  });

  it("weigert toegang voor een medewerker (planner-only)", async () => {
    const { token } = await createTestEmployee("medewerker");
    const response = await app.inject({
      method: "GET",
      url: "/employees",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.statusCode).toBe(403);
  });

  it("laat een planner medewerkers aanmaken, opvragen en soft-deleten", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };

    const createResponse = await app.inject({
      method: "POST",
      url: "/employees",
      headers,
      payload: { naam: "Nieuwe Medewerker", email: "nieuw@test.plaagexpert.nl", rol: "medewerker" },
    });
    expect(createResponse.statusCode).toBe(201);
    const created = createResponse.json().employee;
    expect(created.dagdoel).toBe(7);

    const listResponse = await app.inject({ method: "GET", url: "/employees", headers });
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json().employees.some((e: { id: string }) => e.id === created.id)).toBe(
      true,
    );

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/employees/${created.id}`,
      headers,
    });
    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.json().employee.actief).toBe(false);

    const listAfter = await app.inject({ method: "GET", url: "/employees", headers });
    expect(listAfter.json().employees.some((e: { id: string }) => e.id === created.id)).toBe(false);
  });

  it("geeft 400 bij een ongeldig e-mailadres", async () => {
    const { token } = await createTestEmployee("planner");
    const response = await app.inject({
      method: "POST",
      url: "/employees",
      headers: { authorization: `Bearer ${token}` },
      payload: { naam: "X", email: "geen-email", rol: "medewerker" },
    });
    expect(response.statusCode).toBe(400);
  });
});
