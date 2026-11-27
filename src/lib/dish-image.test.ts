import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./gemini", () => ({
  geminiEnabled: vi.fn(() => true),
  askJson: vi.fn(),
}));

import { candidatePages, findDishPhoto, type WikiPage } from "./dish-image";
import { askJson, geminiEnabled } from "./gemini";

const thumbUrl = (file: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${file}/1280px-${file}`;

const page = (index: number, title: string, description: string, file: string | null = `${title.replace(/ /g, "_")}.jpg`): WikiPage => ({
  index,
  title,
  description,
  ...(file ? { pageimage: file, thumbnail: { source: `${thumbUrl(file)}?utm_source=en.wikipedia.org` } } : {}),
});

// Real search results from en.wikipedia.org, trimmed.
const PARATHA_ROLL = [
  page(1, "Paratha roll", "Street food of Pakistan", null),
  page(2, "Kathi roll", "Street-food dish originating from muthi, India"),
  page(3, "Paratha", "Flatbread from South Asia"),
  page(4, "Butter chicken", "Indian curry dish"),
];
const TIKKA_PIZZA = [
  page(1, "Chicken tikka", "Boneless chicken pieces cooked in a tandoor"),
  page(2, "Chicken tikka masala", "Indo-British dish"),
  page(3, "Paneer tikka", "Indian cuisine"),
  page(4, "Calzone", "Baked Italian folded pizza"),
];
const CHICKEN_HANDI = [
  page(1, "Handi", "Cooking vessel from the Indian subcontinent"),
  page(2, "Curry", "Spiced Asian-inspired sauces and dishes"),
];
const ZINGER = [
  page(1, "KFC", "American fast food restaurant chain"),
  page(2, "Fred Sirieix", "French maître d'hôtel (born 1972)"),
  page(3, "Double Down (sandwich)", "KFC sandwich"),
];
const MASALA_FRIES = [
  page(1, "Chicken tikka masala", "Indo-British dish"),
  page(2, "Masala dosa", "Variant of South Indian food dosa"),
  page(3, "French fries", "Deep-fried strips of potato"),
];

const titles = (pages: WikiPage[]) => pages.map((p) => p.title);

describe("candidatePages", () => {
  it("keeps food articles with a picture that share a distinctive word, best match first", () => {
    expect(titles(candidatePages("Chicken Paratha Roll", PARATHA_ROLL))).toEqual(["Kathi roll", "Paratha"]);
    expect(titles(candidatePages("Masala Fries", MASALA_FRIES))[0]).toBe("French fries");
  });

  it("rejects cookware, restaurants and people even when the name matches", () => {
    expect(candidatePages("Chicken Handi", CHICKEN_HANDI)).toEqual([]);
    expect(candidatePages("Zinger Burger", ZINGER)).toEqual([]);
  });

  it("does not match on 'chicken' alone", () => {
    expect(candidatePages("Chicken Something", [page(1, "Fried chicken", "Dish of fried chicken")])).toEqual([]);
  });
});

/** Serves Wikipedia's search and the photo bytes. */
function serve(pages: WikiPage[], photo: Response | null = null) {
  const fetchMock = vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.startsWith("https://en.wikipedia.org/w/api.php")) return Response.json({ query: { pages } });
    return photo ?? new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/jpeg" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const verdict = (matches: boolean) => ({ matches, reason: "" });

describe("findDishPhoto", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(geminiEnabled).mockReturnValue(true);
    vi.mocked(askJson).mockReset();
  });

  it("uses a photo only after Gemini has looked at it and confirmed the dish", async () => {
    serve(PARATHA_ROLL);
    vi.mocked(askJson).mockResolvedValueOnce(verdict(true));
    const found = await findDishPhoto("Chicken Paratha Roll", "Spiced chicken in a flaky paratha.");
    expect(found).toEqual({
      image: thumbUrl("Kathi_roll.jpg"),
      photo: {
        source: "wikipedia",
        article: "Kathi roll",
        articleUrl: "https://en.wikipedia.org/wiki/Kathi_roll",
        fileUrl: "https://en.wikipedia.org/wiki/File:Kathi_roll.jpg",
      },
    });
    const [prompt, , , images] = vi.mocked(askJson).mock.calls[0];
    expect(prompt).toContain("Chicken Paratha Roll");
    expect(images).toEqual([{ mimeType: "image/jpeg", data: Buffer.from([1, 2, 3]).toString("base64") }]);
  });

  it("shows no photo for Chicken Tikka Pizza when the only photos are of plain tikka", async () => {
    serve(TIKKA_PIZZA);
    vi.mocked(askJson).mockResolvedValue(verdict(false));
    expect(await findDishPhoto("Chicken Tikka Pizza", "Chicken tikka on a pizza base.")).toBeNull();
    // It tells Gemini that a related dish is not a match.
    expect(vi.mocked(askJson).mock.calls[0][0]).toMatch(/only shows part of it|related dish/i);
  });

  it("tries the next photo when Gemini rejects the first", async () => {
    serve(PARATHA_ROLL);
    vi.mocked(askJson).mockResolvedValueOnce(verdict(false)).mockResolvedValueOnce(verdict(true));
    expect((await findDishPhoto("Chicken Paratha Roll", ""))?.photo).toMatchObject({ article: "Paratha" });
  });

  it("checks at most two photos, to spare the Gemini quota", async () => {
    serve(TIKKA_PIZZA);
    vi.mocked(askJson).mockResolvedValue(verdict(false));
    await findDishPhoto("Chicken Tikka Pizza", "");
    expect(askJson).toHaveBeenCalledTimes(2);
  });

  it("skips photos Gemini cannot read (such as SVG drawings)", async () => {
    serve(PARATHA_ROLL, new Response("<svg/>", { headers: { "Content-Type": "image/svg+xml" } }));
    expect(await findDishPhoto("Chicken Paratha Roll", "")).toBeNull();
    expect(askJson).not.toHaveBeenCalled();
  });

  it("shows no photo without Gemini, since nothing could check it", async () => {
    vi.mocked(geminiEnabled).mockReturnValue(false);
    const fetchMock = serve(PARATHA_ROLL);
    expect(await findDishPhoto("Chicken Paratha Roll", "")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows no photo when Wikipedia or Gemini fails, and the recipe still works", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 503 })));
    expect(await findDishPhoto("Chicken Paratha Roll", "")).toBeNull();

    serve(PARATHA_ROLL);
    vi.mocked(askJson).mockRejectedValue(new Error("429"));
    expect(await findDishPhoto("Chicken Paratha Roll", "")).toBeNull();
  });
});
