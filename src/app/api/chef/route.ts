import { askChef } from "@/lib/chef";

export const maxDuration = 60;

// Best-effort limit per server instance, to protect the Gemini free-tier quota.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_REQUESTS;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) {
    return Response.json(
      { error: "Bohat zyada requests. Thori der baad try karein. (Too many requests, please wait a few minutes.)" },
      { status: 429 },
    );
  }

  let message = "";
  try {
    const body = await request.json();
    message = typeof body?.message === "string" ? body.message.trim() : "";
  } catch {
    // fall through to the validation below
  }
  if (message.length < 2 || message.length > 400) {
    return Response.json({ error: "Please write between 2 and 400 characters." }, { status: 400 });
  }

  try {
    return Response.json(await askChef(message));
  } catch (err) {
    console.error("Chef request failed:", err);
    return Response.json(
      { error: "Recipe service abhi dastiyab nahi. Thori der baad try karein." },
      { status: 502 },
    );
  }
}
