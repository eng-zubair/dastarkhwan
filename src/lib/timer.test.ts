import { describe, expect, it } from "vitest";
import { findDuration, formatClock, formatDuration } from "./timer";

describe("findDuration", () => {
  it.each([
    ["Simmer for 20 minutes.", 1200],
    ["Bake 1 hour", 3600],
    ["Rest for 30 seconds", 30],
    ["Cook 5 mins", 300],
    ["Roast for 1.5 hrs", 5400],
    ["Simmer for 20-25 minutes", 1500],
    ["Simmer for 20 – 25 minutes", 1500],
    ["Leave 10 to 15 min", 900],
  ])("%j -> %s seconds", (step, seconds) => {
    expect(findDuration(step)).toBe(seconds);
  });

  it("uses the first duration in the step", () => {
    expect(findDuration("Fry 2 minutes, then simmer 10 minutes")).toBe(120);
  });

  it.each(["Add 2 onions", "Season to taste", "Heat the oven to 180C", ""])("returns null for %j", (step) => {
    expect(findDuration(step)).toBeNull();
  });

  it("ignores durations over 12 hours (likely overnight notes, not timers)", () => {
    expect(findDuration("Marinate for 24 hours")).toBeNull();
  });
});

describe("formatClock", () => {
  it.each([
    [0, "0:00"],
    [59, "0:59"],
    [61, "1:01"],
    [600, "10:00"],
    [3661, "1:01:01"],
    [-5, "0:00"],
    [9.2, "0:10"],
  ])("%s -> %s", (secs, out) => {
    expect(formatClock(secs)).toBe(out);
  });
});

describe("formatDuration", () => {
  it.each([
    [30, "30 sec"],
    [60, "1 min"],
    [300, "5 min"],
    [3600, "1 h"],
    [5400, "1 h 30 min"],
  ])("%s -> %s", (secs, out) => {
    expect(formatDuration(secs)).toBe(out);
  });

  it("does not round 90 seconds up to 2 minutes", () => {
    expect(formatDuration(90)).toBe("1 min 30 sec");
  });

  it("does not round 1 h 59 min 40 s into '1 h 60 min'", () => {
    expect(formatDuration(3600 + 59 * 60 + 40)).toBe("1 h 59 min");
  });
});
