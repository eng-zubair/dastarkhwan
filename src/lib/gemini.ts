import "server-only";
import { GoogleGenAI } from "@google/genai";

// Tried in order: if a model is overloaded (503/504), rate limited (429) or retired (404),
// the next one is used. GEMINI_MODEL, when set, is tried first.
const MODELS = [
  ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
].filter((m, i, all) => all.indexOf(m) === i);

const RETRYABLE = new Set([404, 429, 500, 503, 504]);

let client: GoogleGenAI | null = null;

export function geminiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function ai() {
  client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: 20_000 },
  });
  return client;
}

export type InlineImage = { mimeType: string; data: string };

/**
 * Asks Gemini for JSON that matches `schema` and parses it. Throws if every model fails.
 * `images` (base64) are sent along with the prompt, for questions about a picture.
 */
export async function askJson<T>(prompt: string, schema: object, system: string, images: InlineImage[] = []): Promise<T> {
  const contents = images.length
    ? [{ role: "user", parts: [{ text: prompt }, ...images.map((inlineData) => ({ inlineData }))] }]
    : prompt;
  let lastError: unknown;
  for (const model of MODELS) {
    try {
      const res = await ai().models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          temperature: 0.4,
        },
      });
      if (!res.text) throw new Error(`${model} returned an empty response`);
      return JSON.parse(res.text) as T;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number }).status;
      if (status && !RETRYABLE.has(status)) throw err;
      console.warn(`Gemini model ${model} failed (${status ?? "error"}), trying the next one`);
    }
  }
  throw lastError;
}
