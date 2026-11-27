// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { aiRecipe, summary } from "../../test/recipes";
import { aiRecipeStore, halalStore, rememberAiRecipe, savedStore, toggleSaved } from "./store";

beforeEach(() => {
  localStorage.clear();
});

describe("savedStore", () => {
  it("starts empty", () => {
    expect(savedStore.read()).toEqual([]);
  });

  it("toggleSaved adds a recipe to the front, and removes it the second time", () => {
    toggleSaved(summary("1", "Handi"));
    toggleSaved(summary("2", "Karahi"));
    expect(savedStore.read().map((r) => r.id)).toEqual(["2", "1"]);
    toggleSaved(summary("1", "Handi"));
    expect(savedStore.read().map((r) => r.id)).toEqual(["2"]);
  });

  it("persists to localStorage", () => {
    toggleSaved(summary("1", "Handi"));
    expect(JSON.parse(localStorage.getItem("dk:saved")!)).toHaveLength(1);
  });

  it("survives corrupt localStorage data", () => {
    localStorage.setItem("dk:saved", "{not json");
    expect(savedStore.read()).toEqual([]);
  });

  it("re-renders components that use it", () => {
    const { result } = renderHook(() => savedStore.use());
    expect(result.current).toEqual([]);
    act(() => toggleSaved(summary("1", "Handi")));
    expect(result.current.map((r) => r.id)).toEqual(["1"]);
  });

  it("picks up changes made in another tab", () => {
    const { result } = renderHook(() => savedStore.use());
    act(() => {
      localStorage.setItem("dk:saved", JSON.stringify([summary("9", "From other tab")]));
      window.dispatchEvent(new StorageEvent("storage", { key: "dk:saved" }));
    });
    expect(result.current.map((r) => r.id)).toEqual(["9"]);
  });
});

describe("halalStore", () => {
  it("is on by default", () => {
    expect(halalStore.read()).toBe(true);
  });

  it("remembers when it is turned off", () => {
    halalStore.set(false);
    expect(halalStore.read()).toBe(false);
  });
});

describe("rememberAiRecipe", () => {
  it("keeps only the 30 most recent AI recipes", () => {
    for (let i = 1; i <= 35; i++) rememberAiRecipe(aiRecipe(`ai-${i}`));
    const ids = Object.keys(aiRecipeStore.read());
    expect(ids).toHaveLength(30);
    expect(ids).not.toContain("ai-1");
    expect(ids).toContain("ai-35");
  });
});
