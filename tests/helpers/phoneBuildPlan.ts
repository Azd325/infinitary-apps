import { randomBytes } from "node:crypto";
import type { Core } from "@core/index";
import { seedTask } from "@core/tasks/seedTask";
import type { PressedBuildSettings } from "@shared/buildSettings";
import { RUNS_ON_THIS_MAC } from "@shared/repos";
import type { Scenario } from "../e2e/mockProvider";
import { buildMenu } from "../e2e/scenarios/buildMenu";
import {
  PLAN_CRITIQUE_CARD_TITLE,
  PLAN_CRITIQUE_MARKER,
  PLAN_CRITIQUE_PARTS,
  planCritique,
} from "../e2e/scenarios/planCritique";
import { clearPhoneCards } from "./phoneCrewCards";
import { untilHolds } from "./traceWait";

/**
 * The build menu steps' fixture of the `cards-build` phone journey part
 * (docs/task-graph.md, "Settings picked at approval"): a planning task whose
 * scripted planner puts up a ready plan card of two parts, so the host itself
 * marks its approval and keeps its chain, and the first mate's scripted turn on
 * the approval, which files the builds with start_plan. Real: the card, the
 * press, its draft, start_plan and the filed records. The builds that can start
 * are held open on the stand-in model, and the next plan put up drops them.
 */
const PLANNER = "phone-build-plan-";
const PROMPT = `${PLAN_CRITIQUE_MARKER} read the meter on its first paint`;

/** The desktop journeys' planner, for this fixture's own task alone. */
const planner: Scenario = () => {
  const answer = planCritique();
  return (request) =>
    !request.isFirstmate && request.latestUserTail.includes(PROMPT) ? answer(request) : undefined;
};

/** The desktop journey's filing turn, for this fixture's own plans alone: the home's other plan cards file nothing. */
const filer: Scenario = () => {
  const answer = buildMenu();
  return (request) =>
    request.hasToolResults || request.latestUserTail.includes(PLANNER)
      ? answer(request)
      : undefined;
};

/** Each build's crewmate stays at work: how a build runs is another test's. */
const builds: Scenario = () => (request) =>
  !request.isFirstmate &&
  request.wantsStream &&
  PLAN_CRITIQUE_PARTS.some((part) => request.latestUserTail.includes(part.goal))
    ? { held: true }
    : undefined;

export const phoneBuildPlanScenarios: Scenario[] = [planner, filer, builds];

/** What the part reads: the card's kept picks, the button pressed, and the settings and builds the press filed. */
type BuildPlanState = {
  draft: unknown;
  chosen: string | null;
  settings: PressedBuildSettings | null;
  builds: {
    title: string;
    priority: number;
    model: string | null;
    merging: boolean | null;
    startAt: number | null;
  }[];
};

const plans = new WeakMap<Core, { id: string; card: string }>();

const filedBy = (core: Core, planId: string) =>
  core.services.tasks.get(planId)?.delivery?.requiredActionOffer?.chain?.filed;

const paired = new WeakSet<Core>();

/** Stand-in: the menu lists a second computer, whose models are the home's own, since the test home has none paired. */
function pairMenuComputer(core: Core): void {
  if (paired.has(core)) return;
  paired.add(core);
  const { buildMenus } = core.services.supervisor.cardActions;
  const read = buildMenus.read.bind(buildMenus);
  buildMenus.read = async (...asked) => {
    const menu = await read(...asked);
    if (!menu.ok) return menu;
    const [, , , home] = asked;
    return {
      ...menu,
      computers: [
        { id: RUNS_ON_THIS_MAC, name: home },
        { id: "mini", name: "Mac mini" },
      ],
    };
  };
}

/** `POST swipe-build-plan`: puts a new plan up alone, and answers its card's title and its builds' titles. */
export async function raiseBuildPlan(core: Core): Promise<{ title: string; builds: string[] }> {
  pairMenuComputer(core);
  const { tasks, supervisor } = core.services;
  const before = plans.get(core);
  for (const id of Object.values((before && filedBy(core, before.id))?.tasks ?? {}))
    tasks.close(id, { status: "dropped", reason: "cancelled", actor: "host" });
  await clearPhoneCards(core);
  const { id } = seedTask(tasks, {
    id: `${PLANNER}${randomBytes(4).toString("hex")}`,
    title: "Plan the meter's first paint",
    status: "queued",
    startPolicy: "on-request",
    prompt: PROMPT,
    intent: { goal: PROMPT, userWords: PROMPT, constraints: [{ kind: "read-only" }] },
    shape: { kind: "plan", kind_source: "classifier:test", deliverable: "answer" },
  });
  await supervisor.starts.startQueuedNow(id, { audience: "captain" });
  const card = () =>
    supervisor.cards
      .snapshot()
      .find((open) => open.taskId === id && open.actions.some((action) => action.builds))?.id;
  await untilHolds(() => card() !== undefined, "the planner's plan card", 30_000, 50);
  plans.set(core, { id, card: card() ?? "" });
  supervisor.cards.flushBroadcast();
  return {
    title: PLAN_CRITIQUE_CARD_TITLE,
    builds: PLAN_CRITIQUE_PARTS.map((part) => part.title),
  };
}

const menuHolds = new WeakMap<Core, { refuse: () => void; release: () => void }>();

/** `POST swipe-build-hold`: from now on the computer reads each menu a phone asks for, and answers on `swipe-build-release`. */
export function holdMenus(core: Core): { held: true } {
  const { reviewModels, buildMenus } = core.services.supervisor.cardActions;
  const readModels = reviewModels.read.bind(reviewModels);
  const readBuilds = buildMenus.read.bind(buildMenus);
  let answer = () => {};
  let refuse = () => {};
  const released = new Promise<void>((resolve, reject) => {
    answer = resolve;
    refuse = () => reject(new Error("The stand-in computer refuses its menus"));
  });
  // With no menu asked for, nothing else hears the refusal.
  released.catch(() => {});
  reviewModels.read = async (...asked) => {
    const menu = await readModels(...asked);
    await released;
    return menu;
  };
  buildMenus.read = async (...asked) => {
    const menu = await readBuilds(...asked);
    await released;
    return menu;
  };
  menuHolds.set(core, {
    refuse,
    release: () => {
      reviewModels.read = readModels;
      buildMenus.read = readBuilds;
      answer();
    },
  });
  return { held: true };
}

/** `POST swipe-build-refuse`: every answer held fails, and so does each next one until `swipe-build-release`. */
export function refuseMenus(core: Core): { refused: true } {
  const hold = menuHolds.get(core);
  if (!hold) throw new Error("Hold the menus first");
  hold.refuse();
  return { refused: true };
}

/** `POST swipe-build-release`: every answer held goes out, and the next ones go as they are read. */
export function releaseMenus(core: Core): { held: false } {
  const hold = menuHolds.get(core);
  if (!hold) throw new Error("Hold the menus first");
  menuHolds.delete(core);
  hold.release();
  return { held: false };
}

/** `GET swipe-build-state`: the plan's kept picks, the button pressed, and what the press filed. */
export async function buildPlanState(core: Core): Promise<BuildPlanState> {
  const plan = plans.get(core);
  if (!plan) throw new Error("Put the plan up first");
  const { tasks, cardDrafts } = core.services;
  const record = filedBy(core, plan.id);
  return {
    draft: cardDrafts.read().find((draft) => draft.cardId === plan.card)?.buildSettings ?? null,
    chosen: (await core.dispatch("inf:cards:past", [plan.card]))?.ending.actionId ?? null,
    settings: record?.settings ?? null,
    builds: Object.values(record?.tasks ?? {}).flatMap((id) => {
      const build = tasks.get(id);
      return build
        ? [
            {
              title: build.title,
              priority: build.priority,
              model: build.shape?.override_model_id ?? null,
              merging: build.shape?.autonomy_ask ?? null,
              startAt: build.gate?.until ?? null,
            },
          ]
        : [];
    }),
  };
}
