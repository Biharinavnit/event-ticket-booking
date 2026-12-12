import { describe, expect, it } from "vitest";
import { extractApiErrorMessage } from "../src/utils/error";
import {
  formatCurrency,
  formatDateTime,
  toDateTimeLocalValue,
} from "../src/utils/formatters";
import { isTokenExpired, parseJwtPayload } from "../src/utils/jwt";

function makeJwt(payload) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe("Formatters, Error Extraction & JWT Helpers", () => {
  it("formats currency and date strings cleanly", () => {
    expect(formatCurrency(999)).toContain("999.00");
    expect(formatCurrency("bad")).toContain("0.00");
    expect(formatDateTime(null)).toBe("TBD");
    expect(formatDateTime("invalid-date")).toBe("Invalid date");
    expect(toDateTimeLocalValue("2099-05-10T10:30:00Z")).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
    );
  });

  it("extracts API, network, and fallback error messages", () => {
    expect(
      extractApiErrorMessage({ response: { data: { message: "Email exists" } } })
    ).toBe("Email exists");
    expect(extractApiErrorMessage({ code: "ECONNABORTED" })).toMatch(/timed out/i);
    expect(extractApiErrorMessage({ request: {} })).toMatch(/reach the server/i);
    expect(extractApiErrorMessage(null, "Default error")).toBe("Default error");
  });

  it("parses JWT claims and checks expiration", () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const pastExp = Math.floor(Date.now() / 1000) - 60;

    const validToken = makeJwt({ id: 1, role: "admin", exp: futureExp });
    const expiredToken = makeJwt({ id: 1, role: "user", exp: pastExp });

    expect(parseJwtPayload(validToken)).toMatchObject({ id: 1, role: "admin" });
    expect(isTokenExpired(validToken)).toBe(false);
    expect(isTokenExpired(expiredToken)).toBe(true);
    expect(isTokenExpired("malformed")).toBe(true);
  });
});
