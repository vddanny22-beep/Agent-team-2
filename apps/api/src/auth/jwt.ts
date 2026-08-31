import jwt from "jsonwebtoken";
import type { EmployeeRole } from "@service-scheduling/shared";
import { env } from "../config/env.js";
import { AuthConfigError } from "./errors.js";

export interface AccessTokenPayload {
  sub: string; // Employee.id
  email: string;
  rol: EmployeeRole;
  typ: "access";
}

export interface RefreshTokenPayload {
  sub: string;
  typ: "refresh";
}

export function assertJwtConfigured(): void {
  if (!env.jwtAccessSecret || !env.jwtRefreshSecret) {
    throw new AuthConfigError(
      "JWT_ACCESS_SECRET/JWT_REFRESH_SECRET zijn niet geconfigureerd — er kan geen sessie worden uitgegeven.",
    );
  }
}

export function signAccessToken(payload: Omit<AccessTokenPayload, "typ">): string {
  assertJwtConfigured();
  return jwt.sign({ ...payload, typ: "access" }, env.jwtAccessSecret, {
    expiresIn: env.accessTokenTtl,
  } as jwt.SignOptions);
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, "typ">): string {
  assertJwtConfigured();
  return jwt.sign({ ...payload, typ: "refresh" }, env.jwtRefreshSecret, {
    expiresIn: env.refreshTokenTtl,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  assertJwtConfigured();
  const decoded = jwt.verify(token, env.jwtAccessSecret) as AccessTokenPayload;
  if (decoded.typ !== "access") throw new jwt.JsonWebTokenError("Verkeerd tokentype");
  return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  assertJwtConfigured();
  const decoded = jwt.verify(token, env.jwtRefreshSecret) as RefreshTokenPayload;
  if (decoded.typ !== "refresh") throw new jwt.JsonWebTokenError("Verkeerd tokentype");
  return decoded;
}
