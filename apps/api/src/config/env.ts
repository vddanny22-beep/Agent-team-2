/**
 * Centrale env-config. Leest process.env uit zonder direct te falen bij ontbrekende
 * Google/JWT-secrets, zodat build/typecheck/tests altijd kunnen draaien zonder echte
 * credentials. Ontbrekende auth-config leidt pas tot een fout op het moment dat een
 * daadwerkelijke login-poging plaatsvindt (zie assertGoogleAuthConfigured/assertJwtConfigured
 * in src/auth).
 */

function readEnv(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

export const env = {
  nodeEnv: readEnv("NODE_ENV", "development"),
  port: Number(readEnv("PORT", "3001")),
  host: readEnv("HOST", "0.0.0.0"),

  // Google Workspace SSO (zie §4/§9 stap 3 PLAN.md).
  googleClientId: readEnv("GOOGLE_CLIENT_ID"),
  // Niet gebruikt in de huidige ID-token-verificatieflow (Sign In With Google button geeft
  // direct een ID-token, geen authorization-code-exchange nodig). Wordt aangehouden voor het
  // geval een toekomstige uitbreiding (bv. Google Calendar-sync, buiten scope v1) een
  // server-side OAuth-flow met offline access nodig heeft.
  googleClientSecret: readEnv("GOOGLE_CLIENT_SECRET"),
  allowedGoogleDomain: readEnv("ALLOWED_GOOGLE_DOMAIN"),

  jwtAccessSecret: readEnv("JWT_ACCESS_SECRET"),
  jwtRefreshSecret: readEnv("JWT_REFRESH_SECRET"),
  accessTokenTtl: readEnv("ACCESS_TOKEN_TTL", "15m"),
  refreshTokenTtl: readEnv("REFRESH_TOKEN_TTL", "30d"),

  // Test-only inlog-bypass voor E2E-smoketests (Playwright, §9 stap 11), die zonder echte
  // Google-credentials moeten kunnen inloggen. Uitsluitend actief als dit expliciet én niet in
  // productie wordt aangezet — registreert de route dan niet eens (zie auth/routes.ts).
  e2eTestLoginEnabled: readEnv("E2E_TEST_LOGIN") === "true" && readEnv("NODE_ENV", "development") !== "production",
};
