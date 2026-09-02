import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { prisma } from "../../db.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("GET /suggestions", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  it("filtert kandidaten op de postcodegebieden van de medewerker en past het dagdoel toe", async () => {
    const { token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    await prisma.employee.update({ where: { id: medewerker.id }, data: { dagdoel: 2 } });
    await prisma.postalAreaAssignment.create({
      data: {
        medewerkerId: medewerker.id,
        postcodePrefix: "30",
        actiefVanaf: new Date("2026-01-01"),
      },
    });

    const binnenGebied = await prisma.customer.create({
      data: {
        naam: "Binnen gebied",
        straat: "Kerkweg",
        huisnummer: "1",
        postcode: "3011AB",
        plaats: "Rotterdam",
      },
    });
    const buitenGebied = await prisma.customer.create({
      data: {
        naam: "Buiten gebied",
        straat: "Kerkweg",
        huisnummer: "2",
        postcode: "9999ZZ",
        plaats: "Elders",
      },
    });

    await prisma.contract.create({
      data: {
        customerId: binnenGebied.id,
        frequentie: "F12",
        startdatum: new Date("2026-01-01"),
        status: "actief",
        volgendeVerwachteDatum: new Date("2026-05-01"), // ruim achterstallig t.o.v. 15 juni
      },
    });
    await prisma.contract.create({
      data: {
        customerId: buitenGebied.id,
        frequentie: "F12",
        startdatum: new Date("2026-01-01"),
        status: "actief",
        volgendeVerwachteDatum: new Date("2026-05-01"),
      },
    });

    const response = await app.inject({
      method: "GET",
      url: `/suggestions?employeeId=${medewerker.id}&datum=2026-06-15`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.dailyTarget).toBe(2);
    expect(body.suggestions).toHaveLength(1);
    expect(body.suggestions[0].klantNaam).toBe("Binnen gebied");
  });

  it("negeert contracten die al een actieve Visit hebben", async () => {
    const { token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    await prisma.postalAreaAssignment.create({
      data: {
        medewerkerId: medewerker.id,
        postcodePrefix: "30",
        actiefVanaf: new Date("2026-01-01"),
      },
    });
    const customer = await prisma.customer.create({
      data: {
        naam: "Al gepland",
        straat: "Kerkweg",
        huisnummer: "1",
        postcode: "3011AB",
        plaats: "Rotterdam",
      },
    });
    const contract = await prisma.contract.create({
      data: {
        customerId: customer.id,
        frequentie: "F12",
        startdatum: new Date("2026-01-01"),
        status: "actief",
        volgendeVerwachteDatum: new Date("2026-05-01"),
      },
    });
    await prisma.visit.create({
      data: {
        type: "contract_bezoek",
        contractId: contract.id,
        medewerkerId: medewerker.id,
        geplandeDatum: new Date("2026-06-20"),
        volgordePositie: 1,
        aangemaaktDoor: medewerker.id,
      },
    });

    const response = await app.inject({
      method: "GET",
      url: `/suggestions?employeeId=${medewerker.id}&datum=2026-06-15`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.json().suggestions).toHaveLength(0);
  });

  it("geeft de jobomschrijving mee zodat de planner ziet wat er wordt voorgesteld", async () => {
    const { employee: planner, token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    await prisma.postalAreaAssignment.create({
      data: { medewerkerId: medewerker.id, postcodePrefix: "30", actiefVanaf: new Date("2026-01-01") },
    });
    await prisma.job.create({
      data: {
        adres: "Havenkade 1",
        postcode: "3011AB",
        omschrijving: "Wespennest onder dakgoot",
        spoedniveau: "zeer_spoed",
        aangemaaktDoor: planner.id,
      },
    });

    const response = await app.inject({
      method: "GET",
      url: `/suggestions?employeeId=${medewerker.id}&datum=2026-06-15`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.json().suggestions[0].omschrijving).toBe("Wespennest onder dakgoot");
  });

  it("weigert toegang voor een medewerker", async () => {
    const { employee: medewerker, token } = await createTestEmployee("medewerker");
    const response = await app.inject({
      method: "GET",
      url: `/suggestions?employeeId=${medewerker.id}&datum=2026-06-15`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.statusCode).toBe(403);
  });
});
