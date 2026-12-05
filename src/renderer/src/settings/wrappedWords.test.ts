import type { UsageWrapped } from "@shared/usageWrapped";
import { describe, expect, it } from "vitest";
import { figurePhrase, wrappedFigure } from "./wrappedWords";

// The approved Wrapped plan: the longest run shows on the picture only, in
// days, and always with its unit, since a bare "23" read as unclear.
const read: UsageWrapped = {
  query: { period: "year" },
  since: 0,
  at: 0,
  models: [],
  days: [],
  longestRunDays: 23,
};

describe("the longest run on a Wrapped picture", () => {
  it("carries its unit", () => {
    const figure = wrappedFigure("run", read);
    expect(figure && { value: figure.value, unit: figure.unit }).toEqual({
      value: "23",
      unit: "days",
    });
    expect(figure && figurePhrase(figure)).toBe("Longest run: 23 days");
  });

  it("says one day in the singular", () => {
    expect(wrappedFigure("run", { ...read, longestRunDays: 1 })?.unit).toBe("day");
  });
});
