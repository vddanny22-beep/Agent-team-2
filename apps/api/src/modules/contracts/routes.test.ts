import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { prisma } from "../../db.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("Contract-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  async function createCustomer() {
    return prisma.customer.create({
      data: {
        naam: "Bakkerij Zon",
        straat: "Kerkweg",
        huisnummer: "5",
        postcode: "2611AB",
        plaats: "Delft",
      },
    });
  }

  it("berekent volgendeVerwachteDatum vanuit startdatum als er nog geen bezoek is geweest", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    const customer = await createCustomer();

    const created = await app.inject({
      method: "POST",
      url: "/contracts",
      headers,
      payload: { customerId: customer.id, frequentie: 12, startdatum: "2026-01-01" },
    });
    expect(created.statusCode).toBe(201);
    const contract = created.json().contract;
    expect(contract.laatsteBezoekDatum).toBeNull();
    expect(contract.volgendeVerwachteDatum).toBe("2026-01-31"); // 365/12 ≈ 30 dagen

    const updated = await app.inject({
      method: "PATCH",
      url: `/contracts/${contract.id}`,
      headers,
      payload: { laatsteBezoekDatum: "2026-02-01" },
    });
    expect(updated.json().contract.volgendeVerwachteDatum).toBe("2026-03-03");
  });

  it("beëindigt een contract via DELETE (soft-delete naar status beeindigd)", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    const customer = await createCustomer();

    const created = await app.inject({
      method: "POST",
      url: "/contracts",
      headers,
      payload: { customerId: customer.id, frequentie: 4, startdatum: "2026-01-01" },
    });
    const contractId = created.json().contract.id;

    const deleted = await app.inject({
      method: "DELETE",
      url: `/contracts/${contractId}`,
      headers,
    });
    expect(deleted.json().contract.status).toBe("beeindigd");
  });

  it("weigert een ongeldige frequentie", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    const customer = await createCustomer();

    const response = await app.inject({
      method: "POST",
      url: "/contracts",
      headers,
      payload: { customerId: customer.id, frequentie: 7, startdatum: "2026-01-01" },
    });
    expect(response.statusCode).toBe(400);
  });
});
