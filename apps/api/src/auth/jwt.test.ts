import { beforeEach, describe, expect, it } from "vitest";
import { env } from "../config/env.js";
import {
  assertJwtConfigured,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "./jwt.js";
import { AuthConfigError } from "./errors.js";

describe("jwt", () => {
  beforeEach(() => {
    env.jwtAccessSecret = "test-access-secret";
    env.jwtRefreshSecret = "test-refresh-secret";
  });

  it("faalt duidelijk zonder geconfigureerde secrets", () => {
    env.jwtAccessSecret = "";
    expect(() => assertJwtConfigured()).toThrow(AuthConfigError);
  });

  it("signt en verifieert een access-token met de juiste claims", () => {
    const token = signAccessToken({ sub: "emp-1", email: "test@bedrijf.nl", rol: "planner" });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe("emp-1");
    expect(decoded.email).toBe("test@bedrijf.nl");
    expect(decoded.rol).toBe("planner");
    expect(decoded.typ).toBe("access");
  });

  it("signt en verifieert een refresh-token", () => {
    const token = signRefreshToken({ sub: "emp-2" });
    const decoded = verifyRefreshToken(token);
    expect(decoded.sub).toBe("emp-2");
    expect(decoded.typ).toBe("refresh");
  });

  it("weigert een access-token als refresh-token te gebruiken en andersom", () => {
    const accessToken = signAccessToken({ sub: "emp-1", email: "a@b.nl", rol: "medewerker" });
    expect(() => verifyRefreshToken(accessToken)).toThrow();

    const refreshToken = signRefreshToken({ sub: "emp-1" });
    expect(() => verifyAccessToken(refreshToken)).toThrow();
  });
});
