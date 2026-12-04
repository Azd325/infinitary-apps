import { describe, expect, it } from "vitest";
import { breathTarget, CALM, createCalmLights, fadeToward, stepCalmLights } from "./calm";
import { FM_STATES } from "./targets";

// The calm first mate (INF-8768's approved plan, for people who feel unwell
// watching the first mate spin or flash): its light changes only as fades,
// off to full in no less than 1.2 s and back in no less than 2.4 s, and
// listening shows the slow breath, 0.35 at its top, once every 6 s.

/** mulberry32: a fixed-seed generator, so every run tries the same cases. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LIGHTS = ["ring", "glow", "notice", "lift"] as const;

describe("the calm first mate's light", () => {
  it("never moves faster than the fade rates, whatever its targets do", () => {
    // Each case is a run of frames at a display's frame times (8 ms to the
    // painter's 50 ms cap) with listening, the glow, a notice and the cinch
    // jumping between off and full at random frames, as cues and keys do.
    const random = seeded(8768);
    let fastestRise = 0;
    let fastestFall = 0;
    for (let run = 0; run < 200; run++) {
      const lights = createCalmLights();
      let now = 0;
      let to = { listening: false, glow: 0, notice: 0, lift: 0 };
      for (let frame = 0; frame < 600; frame++) {
        const dt = 0.008 + random() * 0.042;
        now += dt * 1000;
        if (random() < 0.1) {
          to = {
            listening: random() < 0.5,
            glow: random() < 0.5 ? 0 : 1.6 * random(),
            notice: random() < 0.5 ? 0 : 1,
            lift: random() < 0.5 ? 0 : random(),
          };
        }
        const before = { ...lights };
        stepCalmLights(lights, to, dt, now);
        for (const k of LIGHTS) {
          const moved = lights[k] - before[k];
          fastestRise = Math.max(fastestRise, (moved / dt) * 1.2);
          fastestFall = Math.max(fastestFall, (-moved / dt) * 2.4);
        }
      }
    }
    // As a share of the fade rates: 1 is a light moving exactly at its rate.
    expect(fastestRise).toBeLessThanOrEqual(1 + 1e-9);
    expect(fastestFall).toBeLessThanOrEqual(1 + 1e-9);
    // The cases reached the rates, so a faster step would have shown.
    expect(fastestRise).toBeGreaterThan(0.99);
    expect(fastestFall).toBeGreaterThan(0.99);
  });

  it("takes 1.2 s from off to full and 2.4 s back", () => {
    let v = 0;
    for (let i = 0; i < 59; i++) v = fadeToward(v, 1, 0.02);
    expect(v).toBeLessThan(1);
    v = fadeToward(v, 1, 0.02);
    expect(v).toBeCloseTo(1, 9);
    for (let i = 0; i < 119; i++) v = fadeToward(v, 0, 0.02);
    expect(v).toBeGreaterThan(0);
    v = fadeToward(v, 0, 0.02);
    expect(v).toBeCloseTo(0, 9);
  });

  it("breathes to 0.35 three seconds into listening and back to dark at six", () => {
    expect(breathTarget(0)).toBe(0);
    expect(breathTarget(3)).toBeCloseTo(0.35, 9);
    expect(breathTarget(6)).toBeCloseTo(0, 9);
    const lights = createCalmLights();
    let now = 1000;
    stepCalmLights(lights, { listening: true, glow: 0, notice: 0, lift: 0 }, 0.016, now);
    // The breath is slower than the rise, so the ring follows it exactly.
    for (let t = 0; t < 3000; t += 16) {
      now += 16;
      stepCalmLights(lights, { listening: true, glow: 0, notice: 0, lift: 0 }, 0.016, now);
    }
    expect(lights.ring).toBeCloseTo(0.35, 2);
  });

  it("turns no faster than the idle state's own drift", () => {
    expect(CALM.driftSa).toBe(FM_STATES.idle.sa);
    expect(CALM.driftSb).toBe(FM_STATES.idle.sb);
  });
});
