import { expect, test } from "@playwright/test";
import { E2E_MEDEWERKER_EMAIL, E2E_PLANNER_EMAIL, E2E_POSTCODE_PREFIX } from "./env.js";
import { apiPost, loginAs, testLogin } from "./helpers.js";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

test("medewerker logt in, ziet de ingeplande dag en rondt een bezoek af", async ({ page, request }) => {
  // Setup via de API (als planner) — onafhankelijk van de planner-flow-test.
  const plannerSession = await testLogin(request, E2E_PLANNER_EMAIL);
  const medewerkerSession = await testLogin(request, E2E_MEDEWERKER_EMAIL);
  const plannerToken = plannerSession.accessToken;

  const { customer } = await apiPost<{ customer: { id: string } }>(request, plannerToken, "/customers", {
    naam: "E2E Contractklant",
    straat: "Havenkade",
    huisnummer: "9",
    postcode: `${E2E_POSTCODE_PREFIX}033EF`,
    plaats: "Teststad",
  });
  const { contract } = await apiPost<{ contract: { id: string } }>(request, plannerToken, "/contracts", {
    customerId: customer.id,
    frequentie: 12,
    startdatum: todayIso(),
  });
  await apiPost(request, plannerToken, "/visits", {
    type: "contract_bezoek",
    contractId: contract.id,
    medewerkerId: medewerkerSession.employee.id,
    geplandeDatum: todayIso(),
  });

  // Medewerker logt in en ziet exact deze dag.
  await loginAs(page, request, E2E_MEDEWERKER_EMAIL);
  await expect(page).toHaveURL(/\/mijn-dag$/);
  await expect(page.getByText("E2E Contractklant")).toBeVisible();
  await expect(page.getByText("Gepland")).toBeVisible();

  // Bezoek afronden.
  await page.getByRole("button", { name: "Afronden" }).click();
  await expect(page.getByText("Afgerond")).toBeVisible();
  await expect(page.getByRole("button", { name: "Afronden" })).toHaveCount(0);
});
