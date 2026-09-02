import { expect, test } from "@playwright/test";
import { E2E_PLANNER_EMAIL, E2E_POSTCODE_PREFIX } from "./env.js";
import { loginAs } from "./helpers.js";

test("planner logt in, maakt klant/job aan, genereert een suggestie en plant een dag in", async ({
  page,
  request,
}) => {
  await loginAs(page, request, E2E_PLANNER_EMAIL);
  await expect(page).toHaveURL(/\/planner$/);

  // Klant aanmaken.
  await page.goto("/planner/klanten");
  await page.getByRole("button", { name: "Nieuwe klant" }).click();
  await page.getByLabel("Naam").fill("E2E Testrestaurant");
  await page.getByLabel("Straat").fill("Teststraat");
  await page.getByLabel("Huisnr.").fill("1");
  await page.getByLabel("Postcode").fill(`${E2E_POSTCODE_PREFIX}011AB`);
  await page.getByLabel("Plaats").fill("Teststad");
  await page.getByRole("button", { name: "Klant aanmaken" }).click();
  await expect(page.getByText("E2E Testrestaurant")).toBeVisible();

  // Zeer spoedeisende job aanmaken (los adres) zodat hij gegarandeerd in de suggestie verschijnt.
  await page.goto("/planner/jobs");
  await page.getByRole("button", { name: "Nieuwe job" }).click();
  await page.getByLabel("Adres").fill("Teststraat 2");
  await page.getByLabel("Postcode").fill(`${E2E_POSTCODE_PREFIX}022CD`);
  await page.getByLabel("Omschrijving").fill("Wespennest — E2E smoketest");
  await page.getByLabel("Spoedniveau").click();
  await page.getByRole("option", { name: "Zeer spoed" }).click();
  await page.getByRole("button", { name: "Job aanmaken" }).click();
  await expect(page.getByText("Wespennest — E2E smoketest")).toBeVisible();

  // Suggestie genereren en opslaan als dagplanning.
  await page.goto("/planner/suggesties");
  await expect(page.getByRole("button", { name: "Genereren" })).toBeEnabled();
  await page.getByRole("button", { name: "Genereren" }).click();
  await expect(page.getByText("Wespennest — E2E smoketest")).toBeVisible();
  await page.getByRole("button", { name: "Opslaan als dagplanning" }).click();
  await expect(page.getByText(/bezoek\(en\) ingepland/)).toBeVisible();

  // Terugzien op het planbord.
  await page.goto("/planner");
  await expect(page.getByText("1 bezoek", { exact: true })).toBeVisible();
});
