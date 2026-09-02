import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { AuthConfigError, DomainNotAllowedError, InvalidGoogleTokenError } from "./errors.js";

export interface GoogleIdentity {
  email: string;
  naam: string;
  hostedDomain: string | null;
}

let client: OAuth2Client | null = null;

function getClient(): OAuth2Client {
  if (!client) client = new OAuth2Client(env.googleClientId);
  return client;
}

/** Faalt duidelijk zodra er daadwerkelijk ingelogd wordt zonder Google-configuratie. */
export function assertGoogleAuthConfigured(): void {
  if (!env.googleClientId) {
    throw new AuthConfigError(
      "GOOGLE_CLIENT_ID is niet geconfigureerd — Google-login kan niet worden geverifieerd.",
    );
  }
}

/**
 * Verifieert een Google ID-token (verkregen via "Sign in with Google" in de frontend) en
 * controleert het bedrijfsdomein (`hd`-claim) als ALLOWED_GOOGLE_DOMAIN is ingesteld.
 * Losstaande, mockbare functie zodat routes hierop kunnen worden getest zonder netwerkverkeer.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  assertGoogleAuthConfigured();

  let payload;
  try {
    const ticket = await getClient().verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new InvalidGoogleTokenError();
  }

  if (!payload?.email || !payload.email_verified) {
    throw new InvalidGoogleTokenError("Google-account heeft geen geverifieerd e-mailadres");
  }

  const hostedDomain = payload.hd ?? null;
  if (env.allowedGoogleDomain && hostedDomain !== env.allowedGoogleDomain) {
    throw new DomainNotAllowedError();
  }

  return {
    email: payload.email.toLowerCase(),
    naam: payload.name ?? payload.email,
    hostedDomain,
  };
}
