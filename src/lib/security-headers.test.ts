import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

const directives = (csp: string) =>
  Object.fromEntries(
    csp
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...values] = d.split(/\s+/);
        return [name, values];
      }),
  );

describe("contentSecurityPolicy", () => {
  const prod = directives(contentSecurityPolicy({ dev: false }));

  it("only loads scripts from this site, with no eval in production", () => {
    expect(prod["script-src"]).toContain("'self'");
    expect(prod["script-src"]).not.toContain("'unsafe-eval'");
    expect(prod["default-src"]).toEqual(["'self'"]);
  });

  it("allows eval in development, which React needs for debugging", () => {
    expect(directives(contentSecurityPolicy({ dev: true }))["script-src"]).toContain("'unsafe-eval'");
  });

  it("allows Vercel Analytics' debug script in development only (production serves it from /_vercel)", () => {
    expect(directives(contentSecurityPolicy({ dev: true }))["script-src"]).toContain("https://va.vercel-scripts.com");
    expect(prod["script-src"]).not.toContain("https://va.vercel-scripts.com");
  });

  it("allows TheMealDB images and YouTube's privacy-friendly embeds, nothing else", () => {
    expect(prod["img-src"]).toContain("https://www.themealdb.com");
    expect(prod["frame-src"]).toEqual(["https://www.youtube-nocookie.com"]);
  });

  it("only lets the page call its own API", () => {
    expect(prod["connect-src"]).toEqual(["'self'"]);
  });

  it("blocks plugins, framing by other sites and base-tag hijacking", () => {
    expect(prod["object-src"]).toEqual(["'none'"]);
    expect(prod["frame-ancestors"]).toEqual(["'none'"]);
    expect(prod["base-uri"]).toEqual(["'self'"]);
    expect(prod["form-action"]).toEqual(["'self'"]);
  });

  it("is a single header line", () => {
    expect(contentSecurityPolicy({ dev: false })).not.toMatch(/\n/);
  });
});

describe("securityHeaders", () => {
  const headers = Object.fromEntries(securityHeaders({ dev: false }).map((h) => [h.key, h.value]));

  it.each([
    ["X-Content-Type-Options", "nosniff"],
    ["X-Frame-Options", "DENY"],
    ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ])("sets %s: %s", (key, value) => {
    expect(headers[key]).toBe(value);
  });

  it("includes the CSP", () => {
    expect(headers["Content-Security-Policy"]).toBe(contentSecurityPolicy({ dev: false }));
  });

  it("turns off device features the app does not use, but keeps the screen wake lock for cooking mode", () => {
    const policy = headers["Permissions-Policy"];
    expect(policy).toContain("camera=()");
    expect(policy).toContain("microphone=()");
    expect(policy).toContain("geolocation=()");
    expect(policy).toContain("screen-wake-lock=(self)");
  });
});
