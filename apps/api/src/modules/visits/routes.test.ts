import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { prisma } from "../../db.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("Visit-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  async function createCustomer(postcode = "3011AB") {
    return prisma.customer.create({
      data: { naam: "Klant", straat: "Kerkweg", huisnummer: "1", postcode, plaats: "Rotterdam" },
    });
  }

  async function createContract(customerId: string) {
    return prisma.contract.create({
      data: {
        customerId,
        frequentie: "F12",
        startdatum: new Date("2026-01-01"),
        volgendeVerwachteDatum: new Date("2026-01-31"),
      },
    });
  }

  async function createJob(planner: { id: string }, customerId?: string) {
    return prisma.job.create({
      data: {
        klantId: customerId,
        adres: customerId ? undefined : "Havenkade 1",
        postcode: customerId ? undefined : "3011XY",
        omschrijving: "Wespennest",
        spoedniveau: "spoed",
        aangemaaktDoor: planner.id,
      },
    });
  }

  it("een planner plant een contractbezoek in en de job-planning is zichtbaar bij mijn dag", async () => {
    const { token: plannerToken } = await createTestEmployee("planner");
    const { employee: medewerker, token: medewerkerToken } = await createTestEmployee("medewerker");
    const customer = await createCustomer();
    const contract = await createContract(customer.id);

    const created = await app.inject({
      method: "POST",
      url: "/visits",
      headers: { authorization: `Bearer ${plannerToken}` },
      payload: {
        type: "contract_bezoek",
        contractId: contract.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().visit.klantNaam).toBe("Klant");
    expect(created.json().visit.volgordePositie).toBe(1);

    const mine = await app.inject({
      method: "GET",
      url: "/visits/mine?datum=2026-02-10",
      headers: { authorization: `Bearer ${medewerkerToken}` },
    });
    expect(mine.statusCode).toBe(200);
    expect(mine.json().visits).toHaveLength(1);
  });

  it("weigert een job dubbel in te plannen", async () => {
    const { employee: planner, token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    const job = await createJob(planner);
    const headers = { authorization: `Bearer ${token}` };

    const first = await app.inject({
      method: "POST",
      url: "/visits",
      headers,
      payload: {
        type: "job",
        jobId: job.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
      },
    });
    expect(first.statusCode).toBe(201);

    const second = await app.inject({
      method: "POST",
      url: "/visits",
      headers,
      payload: {
        type: "job",
        jobId: job.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-11",
      },
    });
    expect(second.statusCode).toBe(409);
  });

  it("laat een medewerker de eigen volgorde herschikken, maar niet die van een collega", async () => {
    const { employee: medewerker, token: medewerkerToken } = await createTestEmployee("medewerker");
    const { employee: collega } = await createTestEmployee("medewerker");
    const customer = await createCustomer();
    const contractA = await createContract(customer.id);
    const contractB = await createContract(customer.id);

    const visitA = await prisma.visit.create({
      data: {
        type: "contract_bezoek",
        contractId: contractA.id,
        medewerkerId: medewerker.id,
        geplandeDatum: new Date("2026-02-10"),
        volgordePositie: 1,
        aangemaaktDoor: medewerker.id,
      },
    });
    const visitB = await prisma.visit.create({
      data: {
        type: "contract_bezoek",
        contractId: contractB.id,
        medewerkerId: medewerker.id,
        geplandeDatum: new Date("2026-02-10"),
        volgordePositie: 2,
        aangemaaktDoor: medewerker.id,
      },
    });

    const reorder = await app.inject({
      method: "PATCH",
      url: "/visits/reorder",
      headers: { authorization: `Bearer ${medewerkerToken}` },
      payload: {
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
        orderedVisitIds: [visitB.id, visitA.id],
      },
    });
    expect(reorder.statusCode).toBe(200);
    expect(reorder.json().visits[0].id).toBe(visitB.id);

    const forbidden = await app.inject({
      method: "PATCH",
      url: "/visits/reorder",
      headers: { authorization: `Bearer ${medewerkerToken}` },
      payload: {
        medewerkerId: collega.id,
        geplandeDatum: "2026-02-10",
        orderedVisitIds: [visitA.id],
      },
    });
    expect(forbidden.statusCode).toBe(403);
  });

  it("werkt de contract-cachevelden bij zodra een bezoek wordt afgerond", async () => {
    const { token: plannerToken } = await createTestEmployee("planner");
    const { employee: medewerker, token: medewerkerToken } = await createTestEmployee("medewerker");
    const customer = await createCustomer();
    const contract = await createContract(customer.id);

    const created = await app.inject({
      method: "POST",
      url: "/visits",
      headers: { authorization: `Bearer ${plannerToken}` },
      payload: {
        type: "contract_bezoek",
        contractId: contract.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
      },
    });
    const visitId = created.json().visit.id;

    const done = await app.inject({
      method: "PATCH",
      url: `/visits/${visitId}/status`,
      headers: { authorization: `Bearer ${medewerkerToken}` },
      payload: { status: "afgerond" },
    });
    expect(done.statusCode).toBe(200);

    const updatedContract = await prisma.contract.findUniqueOrThrow({ where: { id: contract.id } });
    expect(updatedContract.laatsteBezoekDatum?.toISOString().slice(0, 10)).toBe("2026-02-10");
    expect(updatedContract.volgendeVerwachteDatum?.toISOString().slice(0, 10)).toBe("2026-03-12");
  });

  it("vereist een reden bij status niet_afgerond en weigert bezoeken van een ander", async () => {
    const { token: plannerToken } = await createTestEmployee("planner");
    const { employee: medewerker, token: medewerkerToken } = await createTestEmployee("medewerker");
    const { token: anderToken } = await createTestEmployee("medewerker");
    const customer = await createCustomer();
    const contract = await createContract(customer.id);

    const created = await app.inject({
      method: "POST",
      url: "/visits",
      headers: { authorization: `Bearer ${plannerToken}` },
      payload: {
        type: "contract_bezoek",
        contractId: contract.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
      },
    });
    const visitId = created.json().visit.id;

    const zonderReden = await app.inject({
      method: "PATCH",
      url: `/visits/${visitId}/status`,
      headers: { authorization: `Bearer ${medewerkerToken}` },
      payload: { status: "niet_afgerond" },
    });
    expect(zonderReden.statusCode).toBe(400);

    const vanAnder = await app.inject({
      method: "PATCH",
      url: `/visits/${visitId}/status`,
      headers: { authorization: `Bearer ${anderToken}` },
      payload: { status: "niet_afgerond", redenNietAfgerond: "Klant niet aanwezig" },
    });
    expect(vanAnder.statusCode).toBe(403);

    const metReden = await app.inject({
      method: "PATCH",
      url: `/visits/${visitId}/status`,
      headers: { authorization: `Bearer ${medewerkerToken}` },
      payload: { status: "niet_afgerond", redenNietAfgerond: "Klant niet aanwezig" },
    });
    expect(metReden.statusCode).toBe(200);
    expect(metReden.json().visit.redenNietAfgerond).toBe("Klant niet aanwezig");
  });

  it("zet een job weer op open als de bijbehorende Visit wordt verwijderd", async () => {
    const { employee: planner, token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    const job = await createJob(planner);
    const headers = { authorization: `Bearer ${token}` };

    const created = await app.inject({
      method: "POST",
      url: "/visits",
      headers,
      payload: {
        type: "job",
        jobId: job.id,
        medewerkerId: medewerker.id,
        geplandeDatum: "2026-02-10",
      },
    });
    const visitId = created.json().visit.id;

    const jobIngepland = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
    expect(jobIngepland.status).toBe("ingepland");

    const deleted = await app.inject({ method: "DELETE", url: `/visits/${visitId}`, headers });
    expect(deleted.statusCode).toBe(204);

    const jobOpen = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
    expect(jobOpen.status).toBe("open");
  });
});
