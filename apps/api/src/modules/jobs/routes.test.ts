import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { prisma } from "../../db.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("Job-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  it("maakt een job aan zonder klant (los adres/postcode)", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };

    const response = await app.inject({
      method: "POST",
      url: "/jobs",
      headers,
      payload: {
        adres: "Havenkade 3",
        postcode: "3011XY",
        omschrijving: "Wespennest onder dakgoot",
        spoedniveau: "zeer_spoed",
      },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().job.klantId).toBeNull();
    expect(response.json().job.status).toBe("open");
  });

  it("neemt de postcode van de klant over als deze niet expliciet is opgegeven", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    const customer = await prisma.customer.create({
      data: {
        naam: "Hotel De Zeeuw",
        straat: "Parklaan",
        huisnummer: "8",
        postcode: "2595ZZ",
        plaats: "Den Haag",
      },
    });

    const response = await app.inject({
      method: "POST",
      url: "/jobs",
      headers,
      payload: { klantId: customer.id, omschrijving: "Muizen in keuken" },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().job.postcode).toBe("2595ZZ");
  });

  it("weigert een job zonder klant én zonder postcode", async () => {
    const { token } = await createTestEmployee("planner");
    const response = await app.inject({
      method: "POST",
      url: "/jobs",
      headers: { authorization: `Bearer ${token}` },
      payload: { omschrijving: "Iets zonder locatie" },
    });
    expect(response.statusCode).toBe(400);
  });

  it("annuleert een job via DELETE (soft-delete naar status geannuleerd)", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    const created = await app.inject({
      method: "POST",
      url: "/jobs",
      headers,
      payload: { adres: "Molenlaan 1", postcode: "3311AB", omschrijving: "Mierenplaag" },
    });
    const jobId = created.json().job.id;

    const deleted = await app.inject({ method: "DELETE", url: `/jobs/${jobId}`, headers });
    expect(deleted.json().job.status).toBe("geannuleerd");
  });
});
