import type { Employee } from "@service-scheduling/shared";

const ACCESS_TOKEN_KEY = "sps.accessToken";
const REFRESH_TOKEN_KEY = "sps.refreshToken";
const EMPLOYEE_KEY = "sps.employee";

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  employee: Employee;
}

export function loadSession(): StoredSession | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  const employeeRaw = localStorage.getItem(EMPLOYEE_KEY);
  if (!accessToken || !refreshToken || !employeeRaw) return null;
  try {
    return { accessToken, refreshToken, employee: JSON.parse(employeeRaw) as Employee };
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
  localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(session.employee));
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(EMPLOYEE_KEY);
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}
