import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./mealdb", () => ({
  getCategories: vi.fn(async () => [
    { name: "Chicken", image: "https://www.themealdb.com/images/category/chicken.png", description: "" },
  ]),
}));

import { findDishPhoto, pickPage, type WikiPage } from "./dish-image";
import { getCategories } from "./mealdb";

const page = (index: number, title: string, description: string, file: string | null = `${title}.jpg`): WikiPage => ({
  index,
  title,
  description,
  ...(file
    ? {
        pageimage: file,
        thumbnail: {
          source: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${file}/1280px-${file}?utm_source=en.wikipedia.org`,
        },
      }
    : {}),
});

// Real search results from en.wikipedia.org, trimmed.
const PARATHA_ROLL = [
  page(1, "Paratha roll", "Street food of Pakistan", null),
  page(2, "Kathi roll", "Street-food dish originating from muthi, India"),
  page(3, "Paratha", "Flatbread from South Asia"),
  page(4, "Butter chicken", "Indian curry dish"),
];
const CHICKEN_HANDI = [
  page(1, "Handi", "Cooking vessel from the Indian subcontinent"),
  page(2, "Curry", "Spiced Asian-inspired sauces and dishes"),
  page(3, "Chicken Lahori", "Pakistani curry dish", null),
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

describe("pickPage", () => {
  it("picks a food article that shares the dish's main word, skipping ones without a picture", () => {
    expect(pickPage("Chicken Paratha Roll", PARATHA_ROLL)?.title).toBe("Kathi roll");
  });

  it("prefers the dish's last word (fries) over a shared first word (masala)", () => {
    expect(pickPage("Masala Fries", MASALA_FRIES)?.title).toBe("French fries");
  });

  it("matches the full name when Wikipedia has the dish", () => {
    const pages = [page(1, "Karahi", "Cooking vessel"), page(2, "Chicken karahi", "Pakistani dish")];
    expect(pickPage("Chicken Karahi", pages)?.title).toBe("Chicken karahi");
  });

  it("rejects cookware, restaurants and people even when the name matches", () => {
    expect(pickPage("Chicken Handi", CHICKEN_HANDI)).toBeNull();
    expect(pickPage("Zinger Burger", ZINGER)).toBeNull();
  });

  it("does not match on 'chicken' alone", () => {
    expect(pickPage("Chicken Something", [page(1, "Fried chicken", "Dish of fried chicken")])).toBeNull();
  });
});

describe("findDishPhoto", () => {
  beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));

  it("returns the Wikipedia picture without tracking parameters, with credit links", async () => {
    const fetchMock = vi.fn(async () => Response.json({ query: { pages: PARATHA_ROLL } }));
    vi.stubGlobal("fetch", fetchMock);
    const found = await findDishPhoto("Chicken Paratha Roll", "Chicken");
    expect(found).toEqual({
      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Kathi roll.jpg/1280px-Kathi roll.jpg",
      photo: {
        source: "wikipedia",
        article: "Kathi roll",
        articleUrl: "https://en.wikipedia.org/wiki/Kathi_roll",
        fileUrl: "https://en.wikipedia.org/wiki/File:Kathi_roll.jpg",
      },
    });
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(url.hostname).toBe("en.wikipedia.org");
    expect(url.searchParams.get("gsrsearch")).toBe("Chicken Paratha Roll");
  });

  it("falls back to the category's picture when Wikipedia has nothing suitable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ query: { pages: CHICKEN_HANDI } })));
    expect(await findDishPhoto("Chicken Handi", "Chicken")).toEqual({
      image: "https://www.themealdb.com/images/category/chicken.png",
      photo: { source: "category", label: "Chicken" },
    });
  });

  it("falls back to the category's picture when Wikipedia is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 503 })));
    expect((await findDishPhoto("Chicken Handi", "Chicken"))?.photo).toEqual({ source: "category", label: "Chicken" });
  });

  it("returns null when there is no picture at all, so the recipe still works", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    vi.mocked(getCategories).mockRejectedValueOnce(new Error("offline"));
    expect(await findDishPhoto("Chicken Handi", "Chicken")).toBeNull();
  });
});
