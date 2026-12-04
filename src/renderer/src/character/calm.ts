// The calm first mate (docs/renderer.md, "The calm first mate"): how the
// first mate always moves, for people who feel unwell watching it spin or
// flash. The painter (./firstmatePainter) keeps the shapes and their morphs
// between states, and routes every moving frame's turn and light through here:
//
// - While listening the rings hold the app icon's pose (CALM_REST): nothing
//   turns, tilts or changes size, and a keystroke or a spoken word moves
//   nothing.
// - Every other state turns no faster than the idle drift.
// - A light rises from off to full in no less than riseS and falls back in no
//   less than fallS, so nothing flashes however fast a cue or a key arrives.
// - Listening shows the slow breath: the rings' light rises to breathMax and
//   back once every breathS seconds, counted from when listening began.
//
// The phone draws the same rules (ios/Infinitary/PhoneCharacter.swift), from
// the same numbers.

export const CALM = {
  /** Seconds a light takes, at least, from off to full. */
  riseS: 1.2,
  /** Seconds a light takes, at least, from full to off. */
  fallS: 2.4,
  /** The slow breath: one breath every this many seconds... */
  breathS: 6,
  /** ...at most this much ring light. */
  breathMax: 0.35,
  /** The fastest any state may turn, rad/s: the idle drift (./targets FM_STATES.idle). */
  driftSa: 0.05,
  driftSb: 0.03,
} as const;

/** The rings' rest angles while listening (outer, inner): outer point up, inner flat side up, as on the app icon. */
export const CALM_REST: readonly [number, number] = [0, Math.PI / 6];

/** The inner ring takes this share of the outer ring's light. */
const INNER_SHARE = 0.85;

/** One frame's step of a light toward where it is going, bounded by the fade rates. */
export function fadeToward(from: number, target: number, dt: number): number {
  const step = target - from;
  return from + Math.max(-dt / CALM.fallS, Math.min(dt / CALM.riseS, step));
}

/** The slow breath's ring light, `sinceS` seconds after listening began. */
export function breathTarget(sinceS: number): number {
  return CALM.breathMax * (0.5 - 0.5 * Math.cos((sinceS / CALM.breathS) * 2 * Math.PI));
}

/** A turn rate held to the drift's own size, either way. */
export function driftLimited(rate: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, rate));
}

/** The lights the calm first mate moves only at the fade rates. */
export type CalmLights = {
  /** The rings' own light while listening, 0..1. */
  ring: number;
  /** The ambient glow behind the character. */
  glow: number;
  /** The notice ring's light, 0..1. */
  notice: number;
  /** The cinch's lift on the wires. */
  lift: number;
  /** When listening began, ms on the stage clock, and whether it was listening last frame. */
  listenAt: number;
  wasListening: boolean;
};

export function createCalmLights(): CalmLights {
  return { ring: 0, glow: 0, notice: 0, lift: 0, listenAt: 0, wasListening: false };
}

/** Where each light is going this frame; the step moves them toward it. */
export type CalmTargets = {
  listening: boolean;
  glow: number;
  notice: number;
  lift: number;
};

/** Step the calm lights once a frame: `now` in ms on the stage clock, `dt` in seconds. */
export function stepCalmLights(c: CalmLights, to: CalmTargets, dt: number, now: number): void {
  if (to.listening && !c.wasListening) c.listenAt = now;
  c.wasListening = to.listening;
  const ring = to.listening ? breathTarget((now - c.listenAt) / 1000) : 0;
  c.ring = fadeToward(c.ring, ring, dt);
  c.glow = fadeToward(c.glow, to.glow, dt);
  c.notice = fadeToward(c.notice, to.notice, dt);
  c.lift = fadeToward(c.lift, to.lift, dt);
}

/** The light on ring `ri` (0 outer, 1 inner). */
export function ringLight(c: CalmLights, ri: number): number {
  return c.ring * (ri === 0 ? 1 : INNER_SHARE);
}

type Rgb = readonly [number, number, number] | readonly number[];

/** The lit rings: a soft wide stroke under a bright thin one, by each ring's light and the flat morph `f`. */
export function drawRingLight(
  ctx: CanvasRenderingContext2D,
  c: CalmLights,
  rings: readonly (readonly number[])[],
  pts: readonly (readonly number[])[],
  f: number,
  wide: Rgb,
  core: Rgb,
  scale: number,
): void {
  const rgba = (col: Rgb, a: number) =>
    `rgba(${Math.round(col[0] as number)},${Math.round(col[1] as number)},${Math.round(col[2] as number)},${a})`;
  ctx.save();
  ctx.lineJoin = "round";
  rings.forEach((ring, ri) => {
    const L = Math.min(1, ringLight(c, ri)) * f;
    if (L < 0.02) return;
    const path = () => {
      ctx.beginPath();
      ring.forEach((v, k) => {
        const p = pts[v] as readonly number[];
        if (k === 0) ctx.moveTo(p[0] as number, p[1] as number);
        else ctx.lineTo(p[0] as number, p[1] as number);
      });
      ctx.closePath();
    };
    for (const [width, col, a] of [
      [7, wide, 0.2 * L],
      [3.2, wide, 0.34 * L],
      [1.5, core, Math.min(1, 0.95 * L)],
    ] as const) {
      ctx.lineWidth = width * scale;
      ctx.strokeStyle = rgba(col, a);
      path();
      ctx.stroke();
    }
  });
  ctx.restore();
}
