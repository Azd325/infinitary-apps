import type { UsageWrapped } from "@shared/usageWrapped";
import { WRAPPED_DEFAULTS } from "@shared/wrappedPicture";
import { describe, expect, it, vi } from "vitest";
import type { WrappedPictureDrawer } from "../host";
import { drawSavedWrappedPicture } from "./homeUsage";

// INF-8916 part wrapped-phone: `inf:usage:wrapped-picture` draws the Wrapped PNG on the computer
// using its saved options (`appearance.usageWrapped`, or the approved plan's defaults before any)
// and refuses cleanly when the host cannot draw or the saved period has no numbers yet.

const SAMPLE_READ: UsageWrapped = {
  query: { period: "year" },
  since: Date.UTC(2026, 0, 1),
  at: Date.UTC(2026, 5, 1),
  firstDay: "2026-01-01",
  lastDay: "2026-06-01",
  finished: 12,
  models: [],
  days: [{ date: "2026-05-01", finished: 12 }],
};

describe("drawSavedWrappedPicture", () => {
  it("uses the computer's saved Wrapped options and language", async () => {
    const readWrapped = vi.fn(async () => ({ ...SAMPLE_READ, query: { period: "30d" as const } }));
    const draw = vi.fn<WrappedPictureDrawer>(async () => ({
      name: "Infinitary Wrapped 2026.png",
      data: "iVBORw0KGgo=",
    }));

    const result = await drawSavedWrappedPicture(
      readWrapped,
      {
        look: "orbit",
        colors: "ember",
        period: "30d",
        name: "@captain",
        order: ["peak", "tasks"],
      },
      draw,
      "ja",
    );

    expect(readWrapped).toHaveBeenCalledWith({ period: "30d" });
    expect(draw).toHaveBeenCalledTimes(1);
    const [input] = draw.mock.calls[0] ?? [];
    expect(input?.choices.look).toBe("orbit");
    expect(input?.choices.colors).toBe("ember");
    expect(input?.choices.period).toBe("30d");
    expect(input?.choices.name).toBe("@captain");
    expect(input?.choices.order.slice(0, 2)).toEqual(["peak", "tasks"]);
    expect(input?.language).toBe("ja");
    expect(result).toEqual({ name: "Infinitary Wrapped 2026.png", data: "iVBORw0KGgo=" });
  });

  it("falls back to the approved plan's defaults when no options were saved", async () => {
    const readWrapped = vi.fn(async () => SAMPLE_READ);
    const draw = vi.fn<WrappedPictureDrawer>(async () => ({
      name: "Infinitary Wrapped 2026.png",
      data: "iVBORw0KGgo=",
    }));

    await drawSavedWrappedPicture(readWrapped, undefined, draw, "en");

    expect(readWrapped).toHaveBeenCalledWith({ period: "year" });
    const [input] = draw.mock.calls[0] ?? [];
    expect(input?.choices.look).toBe(WRAPPED_DEFAULTS.look);
    expect(input?.choices.colors).toBe(WRAPPED_DEFAULTS.colors);
    expect(input?.choices.order).toEqual(WRAPPED_DEFAULTS.order);
  });

  it("refuses when the host has no picture drawer", async () => {
    const readWrapped = vi.fn(async () => SAMPLE_READ);
    await expect(drawSavedWrappedPicture(readWrapped, undefined, undefined, "en")).rejects.toThrow(
      /Wrapped picture could not be drawn/i,
    );
    expect(readWrapped).not.toHaveBeenCalled();
  });

  it("refuses when the saved period has no numbers to draw", async () => {
    const emptyRead: UsageWrapped = {
      query: { period: "30d" },
      since: Date.UTC(2026, 4, 1),
      at: Date.UTC(2026, 5, 1),
      models: [],
      days: [],
    };
    const draw = vi.fn(async () => ({ name: "unused.png", data: "abc" }));
    await expect(
      drawSavedWrappedPicture(async () => emptyRead, undefined, draw, "en"),
    ).rejects.toThrow(/Nothing to draw yet/i);
    expect(draw).not.toHaveBeenCalled();
  });
});
