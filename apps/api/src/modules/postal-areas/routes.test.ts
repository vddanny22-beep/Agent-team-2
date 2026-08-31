import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("PostalAreaAssignment-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  it("staat variabele prefix-lengte toe (1 t/m 4 cijfers) en weigert ongeldige waarden", async () => {
    const { token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    const headers = { authorization: `Bearer ${token}` };

    const fijn = await app.inject({
      method: "POST",
      url: "/postal-areas",
      headers,
      payload: { medewerkerId: medewerker.id, postcodePrefix: "3011", notitie: "Fijnmazig" },
    });
    expect(fijn.statusCode).toBe(201);
    expect(fijn.json().postalArea.postcodePrefix).toBe("3011");

    const grof = await app.inject({
      method: "POST",
      url: "/postal-areas",
      headers,
      payload: { medewerkerId: medewerker.id, postcodePrefix: "30", notitie: "Grof" },
    });
    expect(grof.statusCode).toBe(201);
    expect(grof.json().postalArea.postcodePrefix).toBe("30");

    const ongeldig = await app.inject({
      method: "POST",
      url: "/postal-areas",
      headers,
      payload: { medewerkerId: medewerker.id, postcodePrefix: "30AB" },
    });
    expect(ongeldig.statusCode).toBe(400);
  });

  it("kan een toewijzing verwijderen", async () => {
    const { token } = await createTestEmployee("planner");
    const { employee: medewerker } = await createTestEmployee("medewerker");
    const headers = { authorization: `Bearer ${token}` };

    const created = await app.inject({
      method: "POST",
      url: "/postal-areas",
      headers,
      payload: { medewerkerId: medewerker.id, postcodePrefix: "25" },
    });
    const id = created.json().postalArea.id;

    const deleted = await app.inject({ method: "DELETE", url: `/postal-areas/${id}`, headers });
    expect(deleted.statusCode).toBe(204);

    const list = await app.inject({ method: "GET", url: "/postal-areas", headers });
    expect(list.json().postalAreas.some((a: { id: string }) => a.id === id)).toBe(false);
  });
});
