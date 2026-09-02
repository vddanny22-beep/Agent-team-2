import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../../app.js";
import { cleanDatabase, createTestEmployee } from "../../test/helpers.js";

describe("Customer-routes", () => {
  const app = buildApp({ logger: false });

  afterEach(async () => {
    await cleanDatabase();
  });

  async function createCustomer(headers: Record<string, string>) {
    return app.inject({
      method: "POST",
      url: "/customers",
      headers,
      payload: {
        naam: "Restaurant De Kroon",
        straat: "Dorpsstraat",
        huisnummer: "12",
        postcode: "3011AB",
        plaats: "Rotterdam",
      },
    });
  }

  it("maakt een klant aan, werkt bij en soft-delete", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };

    const created = await createCustomer(headers);
    expect(created.statusCode).toBe(201);
    const customer = created.json().customer;

    const updated = await app.inject({
      method: "PATCH",
      url: `/customers/${customer.id}`,
      headers,
      payload: { plaats: "Schiedam" },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().customer.plaats).toBe("Schiedam");

    const deleted = await app.inject({
      method: "DELETE",
      url: `/customers/${customer.id}`,
      headers,
    });
    expect(deleted.json().customer.actief).toBe(false);
  });

  it("filtert op zoekterm (naam/postcode/plaats)", async () => {
    const { token } = await createTestEmployee("planner");
    const headers = { authorization: `Bearer ${token}` };
    await createCustomer(headers);

    const found = await app.inject({ method: "GET", url: "/customers?search=Kroon", headers });
    expect(found.json().customers.length).toBe(1);

    const notFound = await app.inject({
      method: "GET",
      url: "/customers?search=Onvindbaar",
      headers,
    });
    expect(notFound.json().customers.length).toBe(0);
  });

  it("geeft 404 voor een onbekende klant", async () => {
    const { token } = await createTestEmployee("planner");
    const response = await app.inject({
      method: "GET",
      url: "/customers/00000000-0000-0000-0000-000000000000",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.statusCode).toBe(404);
  });
});
