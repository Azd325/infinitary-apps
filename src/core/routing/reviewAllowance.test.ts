import type { CatalogModelView } from "@shared/quota";
import { describe, expect, it } from "vitest";
import { route, type SlottedRef } from "./routingEngine";

// INF-9161, the captain's near-floor answer: a review leaves every other
// provider's model at 10% or less, or on credits, when a model of its
// builder's provider at the same level is above 10%. Otherwise the reviewer
// still goes to another provider, as before.

const CLAUDE = { provider: "anthropic-claude", id: "claude-opus-5-5" };
const SOL = { provider: "openai-codex", id: "gpt-6.1-sol" };
const GROK = { provider: "xai", id: "grok-4.5" };
const CATALOG_PROVIDER: Record<string, string> = {
  "anthropic-claude": "claude",
  "openai-codex": "codex",
  xai: "grok",
};

type Reading = Pick<
  CatalogModelView,
  "effectivePercentRemaining" | "spendPriority" | "lastsThroughReset" | "onCredits"
>;

/** Readings as the quota catalog carries them: room, conserve, near the floor, on credits, none. */
const READINGS = {
  room: { effectivePercentRemaining: 80, spendPriority: 0.6, lastsThroughReset: true },
  conserve: { effectivePercentRemaining: 35, spendPriority: -0.4, lastsThroughReset: false },
  floor: { effectivePercentRemaining: 4, spendPriority: -3.3, lastsThroughReset: false },
  atTen: { effectivePercentRemaining: 10, spendPriority: -2.1, lastsThroughReset: false },
  credits: { effectivePercentRemaining: 0, spendPriority: -5, onCredits: true },
  unread: {},
  scoreless: { effectivePercentRemaining: 60 },
} satisfies Record<string, Reading>;
type ReadingName = keyof typeof READINGS;

function review(models: [typeof CLAUDE, ReadingName][]) {
  const catalog: CatalogModelView[] = models.map(([ref, reading]) => ({
    provider: CATALOG_PROVIDER[ref.provider] as string,
    id: ref.id,
    label: ref.id,
    ...READINGS[reading],
  }));
  const refs = models.map(([ref]) => ref);
  const slotted: SlottedRef[] = refs.map((ref) => ({ ...ref, slot: "high" }));
  return route({
    catalog,
    available: refs,
    slotted,
    pins: [],
    bucket: "high",
    avoidProvider: CLAUDE.provider,
  });
}

describe("route - a review leaves a nearly spent provider (INF-9161)", () => {
  it("keeps the recorded review on Claude at 80% over Sol at 4%, and says so", () => {
    const decision = review([
      [CLAUDE, "room"],
      [SOL, "floor"],
    ]);
    expect(decision.choice).toEqual(CLAUDE);
    expect(decision.reviewer).toEqual({ outcome: "kept", passedOver: SOL });
    expect(decision.candidates.find((fact) => fact.model === SOL.id)?.status).toBe(
      "eligible at high, passed over for allowance",
    );
  });

  it("still sends the review to the other provider while it is above the floor, projected to run out", () => {
    const decision = review([
      [CLAUDE, "room"],
      [SOL, "conserve"],
    ]);
    expect(decision.choice).toEqual(SOL);
    expect(decision.reviewer).toEqual({ outcome: "away", passedOver: CLAUDE });
  });

  it("still sends the review to the other provider when both sides are at the floor", () => {
    const decision = review([
      [CLAUDE, "atTen"],
      [SOL, "floor"],
    ]);
    expect(decision.choice).toEqual(SOL);
    // Claude at 10% still ranked ahead of Sol at 4%, so the record names it.
    expect(decision.reviewer).toEqual({ outcome: "away", passedOver: CLAUDE });
  });

  it("moves the review to the builder's provider when the other one is on credits", () => {
    const decision = review([
      [CLAUDE, "conserve"],
      [SOL, "credits"],
    ]);
    expect(decision.choice).toEqual(CLAUDE);
    expect(decision.reviewer).toEqual({ outcome: "kept", passedOver: SOL });
  });

  it("never calls the pick the only candidate while a builder model it beat stood beside it", () => {
    const decision = review([
      [CLAUDE, "floor"],
      [SOL, "room"],
    ]);
    expect(decision.choice).toEqual(SOL);
    expect(decision.reviewer).toBeUndefined();
    expect(decision.decidedBy).toBe("band");
  });
});

/**
 * Bounded check (docs/routing.md, "Choosing a model"): every reading of one
 * builder model and one or two other providers' models at a level, run on
 * route() itself. The two rules, from INF-9161's approved plan:
 * 1. a review never starts on another provider's model at or below the
 *    floor (or on credits) while a builder-provider model at that level is
 *    above it;
 * 2. it never starts on the builder's provider while another provider's
 *    model at that level is above the floor or has no reading.
 */
describe("route - the review's provider rule over every reading (bounded)", () => {
  const names = Object.keys(READINGS) as ReadingName[];
  const atFloor = (name: ReadingName) => {
    const reading: Reading = READINGS[name];
    return (
      reading.onCredits === true ||
      (typeof reading.effectivePercentRemaining === "number" &&
        reading.effectivePercentRemaining <= 10)
    );
  };
  const above = (name: ReadingName) => {
    const reading: Reading = READINGS[name];
    return (
      reading.onCredits !== true &&
      typeof reading.effectivePercentRemaining === "number" &&
      reading.effectivePercentRemaining > 10
    );
  };
  const cases: [typeof CLAUDE, ReadingName][][] = [];
  for (const builder of names) {
    for (const sol of names) {
      cases.push([
        [CLAUDE, builder],
        [SOL, sol],
      ]);
      for (const grok of names) {
        cases.push([
          [CLAUDE, builder],
          [SOL, sol],
          [GROK, grok],
        ]);
      }
    }
  }

  it(`holds for all ${cases.length} cases of two and three providers`, () => {
    const broken: string[] = [];
    for (const models of cases) {
      const decision = review(models);
      const [[, builder], ...others] = models as [[typeof CLAUDE, ReadingName], ...typeof models];
      const builderAbove = above(builder);
      const picked = models.find(
        ([ref]) => ref.provider === decision.choice?.provider && ref.id === decision.choice.id,
      );
      const label = models.map(([ref, name]) => `${ref.provider}:${name}`).join(" ");
      if (!picked) {
        broken.push(`${label}: nothing picked`);
        continue;
      }
      if (picked[0] !== CLAUDE && atFloor(picked[1]) && builderAbove)
        broken.push(`${label}: rule 1, picked ${picked[0].provider} at the floor`);
      if (picked[0] === CLAUDE && others.some(([, name]) => !atFloor(name)))
        broken.push(`${label}: rule 2, stayed on the builder's provider`);
    }
    expect(broken).toEqual([]);
  });
});
