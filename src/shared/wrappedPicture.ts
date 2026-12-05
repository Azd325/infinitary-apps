import type { UsageWrapped } from "./usageWrapped";

/**
 * The Wrapped picture's rules (docs/usage.md, "Wrapped"; INF-8916's
 * approved plan): which looks there are, which numbers each shows, and how
 * pressing a number on the picture swaps it for another. Pure, so the view,
 * its tests and a later surface read the same rules.
 */

/** The looks the captain chose for the first build, in the order the view offers them. */
export const WRAPPED_LOOKS = ["tiles", "ring", "orbit"] as const;
export type WrappedLook = (typeof WRAPPED_LOOKS)[number];

export const WRAPPED_COLORS = ["space", "ember", "day"] as const;
export type WrappedColors = (typeof WRAPPED_COLORS)[number];

/**
 * The numbers a picture can show. `course` is the share of decisions where
 * the captain changed the crew's recommendation (Overruled), and `calls`
 * the decisions made.
 */
export const WRAPPED_NUMBERS = [
  "tasks",
  "day",
  "cost",
  "course",
  "hours",
  "peak",
  "merged",
  "run",
  "models",
  "calls",
  "tokens",
] as const;
export type WrappedNumber = (typeof WRAPPED_NUMBERS)[number];

/** What the view opens on: the approved plan's wrapped_plan settings (version 2). */
export const WRAPPED_DEFAULTS: {
  look: WrappedLook;
  colors: WrappedColors;
  order: readonly WrappedNumber[];
} = {
  look: "tiles",
  colors: "space",
  order: WRAPPED_NUMBERS,
};

/** The numbers that can take a look's largest place: a count or measure, never a weekday or a run. */
export const LEAD_NUMBERS: ReadonlySet<WrappedNumber> = new Set([
  "tasks",
  "hours",
  "course",
  "peak",
  "cost",
  "tokens",
  "merged",
]);

/** How many numbers each look has room for, its lead included. */
export const LOOK_ROOM: Readonly<Record<WrappedLook, number>> = {
  tiles: 5,
  ring: 4,
  orbit: 4,
};

/** Below this many recorded days a picture draws only its own days, never a mostly empty period. */
export const SHORT_RECORD_DAYS = 100;

/** The numbers the read answered: one nothing in the record feeds is absent, so it never shows. */
export function presentNumbers(read: UsageWrapped): ReadonlySet<WrappedNumber> {
  const present = new Set<WrappedNumber>();
  if (read.finished !== undefined) present.add("tasks");
  if (read.bestDay !== undefined) present.add("day");
  if (read.cost !== undefined && read.cost > 0) present.add("cost");
  if (read.decisions) {
    present.add("course");
    present.add("calls");
  }
  if (read.crewMs !== undefined) present.add("hours");
  if (read.peakCrew !== undefined) present.add("peak");
  if (read.merged !== undefined) present.add("merged");
  if (read.longestRunDays !== undefined) present.add("run");
  if (read.models.length > 0) present.add("models");
  if (read.tokens !== undefined && read.tokens > 0) present.add("tokens");
  return present;
}

/**
 * The numbers a look shows, in their places, lead first. The lead is the
 * first number in `order` that can lead (Crew orbit's is always peak crew
 * while the read has it); the rest follow in `order` until the look is full.
 */
export function shownNumbers(
  look: WrappedLook,
  order: readonly WrappedNumber[],
  present: ReadonlySet<WrappedNumber>,
): WrappedNumber[] {
  const available = order.filter((number) => present.has(number));
  const lead =
    look === "orbit" && present.has("peak")
      ? "peak"
      : (available.find((number) => LEAD_NUMBERS.has(number)) ?? available[0]);
  if (lead === undefined) return [];
  return [lead, ...available.filter((number) => number !== lead)].slice(0, LOOK_ROOM[look]);
}

/** `order` with `a` and `b` in each other's places. */
export function swapNumbers(
  order: readonly WrappedNumber[],
  a: WrappedNumber,
  b: WrappedNumber,
): WrappedNumber[] {
  return order.map((number) => (number === a ? b : number === b ? a : number));
}

/**
 * What the menu of the number in `place` offers: every number that, swapped
 * with it, lands in that very place. So each choice changes the picture, a
 * look offers only what it has room to draw, the lead offers only numbers
 * that can lead, and Crew orbit's other places never offer peak crew.
 */
export function placeChoices(
  look: WrappedLook,
  order: readonly WrappedNumber[],
  present: ReadonlySet<WrappedNumber>,
  place: number,
): WrappedNumber[] {
  const shown = shownNumbers(look, order, present);
  const here = shown[place];
  if (here === undefined) return [];
  return order.filter(
    (number) =>
      number !== here &&
      present.has(number) &&
      shownNumbers(look, swapNumbers(order, here, number), present)[place] === number,
  );
}

/**
 * The days a picture draws, oldest first: the period's own days, or only
 * the recorded ones when they span fewer than `SHORT_RECORD_DAYS`.
 */
export function drawnDays(read: UsageWrapped): UsageWrapped["days"] {
  if (!read.firstDay || !read.lastDay) return [];
  const first = read.days.findIndex((day) => day.date === read.firstDay);
  const last = read.days.findIndex((day) => day.date === read.lastDay);
  if (first < 0 || last < first) return read.days;
  const recorded = read.days.slice(first, last + 1);
  return recorded.length < SHORT_RECORD_DAYS ? recorded : read.days;
}
