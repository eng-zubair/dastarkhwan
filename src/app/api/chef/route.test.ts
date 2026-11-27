import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/chef", () => ({ askChef: vi.fn() }));

import { askChef } from "@/lib/chef";
import { POST } from "./route";

let ipCounter = 0;
/** Each test gets its own IP, because the rate limiter keeps state for the whole module. */
const freshIp = () => `10.0.0.${++ipCounter}`;

function post(body: unknown, ip = freshIp()) {
  return POST(
    new Request("http://localhost/api/chef", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 192.168.0.1` },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const ok = { engine: "basic", reply: "Here you go", recipes: [], aiRecipe: null };

beforeEach(() => {
  vi.mocked(askChef).mockReset();
  vi.mocked(askChef).mockResolvedValue(ok as never);
});

describe("POST /api/chef", () => {
  it("returns the chef's answer for a trimmed message", async () => {
    const res = await post({ message: "  chicken aloo  " });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(ok);
    expect(askChef).toHaveBeenCalledWith("chicken aloo");
  });

  it.each([
    ["too short", { message: "a" }],
    ["too long", { message: "x".repeat(401) }],
    ["not a string", { message: 42 }],
    ["missing", {}],
    ["not JSON", "{oops"],
  ])("rejects a message that is %s with 400", async (_, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(askChef).not.toHaveBeenCalled();
  });

  it("allows 20 requests per IP in 10 minutes, then answers 429", async () => {
    const ip = freshIp();
    for (let i = 0; i < 20; i++) expect((await post({ message: "chicken" }, ip)).status).toBe(200);
    const blocked = await post({ message: "chicken" }, ip);
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toMatch(/Too many requests/);
    expect((await post({ message: "chicken" })).status).toBe(200); // other users are unaffected
  });

  it("lets an IP back in once the 10-minute window has passed", async () => {
    vi.useFakeTimers();
    try {
      const ip = freshIp();
      for (let i = 0; i < 21; i++) await post({ message: "chicken" }, ip);
      vi.advanceTimersByTime(10 * 60 * 1000 + 1);
      expect((await post({ message: "chicken" }, ip)).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it("answers 502 with a friendly message when the chef throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(askChef).mockRejectedValueOnce(new Error("TheMealDB request failed (503)"));
    const res = await post({ message: "chicken" });
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/dastiyab nahi/);
  });
});
