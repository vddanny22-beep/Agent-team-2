import type { APIRequestContext, Page } from "@playwright/test";
import { API_URL, WEB_URL } from "./env.js";

export interface Session {
  accessToken: string;
  refreshToken: string;
  employee: { id: string; naam: string; email: string; rol: string };
}

/** Vraagt een sessie op via de test-only /auth/test-login-route (zie apps/api/src/auth/routes.ts),
 * zonder een browserpagina aan te raken — handig voor testsetup via de API. */
export async function testLogin(request: APIRequestContext, email: string): Promise<Session> {
  const response = await request.post(`${API_URL}/auth/test-login`, { data: { email } });
  if (!response.ok()) {
    throw new Error(`test-login mislukt voor ${email}: ${response.status()} ${await response.text()}`);
  }
  return response.json();
}

/** Zet een sessie in localStorage van de meegegeven pagina, zodat de PWA denkt ingelogd te zijn. */
export async function applySessionToPage(page: Page, session: Session): Promise<void> {
  await page.goto(`${WEB_URL}/login`);
  await page.evaluate((s) => {
    localStorage.setItem("sps.accessToken", s.accessToken);
    localStorage.setItem("sps.refreshToken", s.refreshToken);
    localStorage.setItem("sps.employee", JSON.stringify(s.employee));
  }, session);
  await page.reload();
}

/** Combinatie van testLogin() + applySessionToPage() voor het gangbare geval. */
export async function loginAs(page: Page, request: APIRequestContext, email: string): Promise<Session> {
  const session = await testLogin(request, email);
  await applySessionToPage(page, session);
  return session;
}

export async function apiPost<T>(
  request: APIRequestContext,
  token: string,
  path: string,
  data: unknown,
): Promise<T> {
  const response = await request.post(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    data,
  });
  if (!response.ok()) {
    throw new Error(`POST ${path} mislukt: ${response.status()} ${await response.text()}`);
  }
  return response.json();
}
