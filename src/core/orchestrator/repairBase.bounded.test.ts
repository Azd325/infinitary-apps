import type { MergeRepairDeclaration } from "@shared/checkRepair";
import type { MergeReview } from "@shared/mergeReview";
import { expect, it, vi } from "vitest";
import { freshDatabase } from "../../../tests/helpers/database";
import { noSurfaceProof } from "../../../tests/helpers/liveValidation";
import { FakeForge } from "../../../tests/helpers/prCiHarness";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { standingApproval } from "../../../tests/helpers/settleHarness";
import { seedDelivery } from "../../../tests/helpers/taskDelivery";
import type { MergeAuthorization } from "../storage/taskRecordTypes";
import { seedTask } from "../tasks/seedTask";
import { TaskService } from "../tasks/taskService";
import { RepoRegistry } from "../workspace/repoRegistry";
import { seedProject } from "../workspace/seedProject";
import { currentCarefulApproval } from "./carefulRepair";
import { createChangeDelivery } from "./changeDelivery";

/**
 * The rule (docs/delivery-rigor.md, "Repairs"; INF-18671's goal): a repair of
 * a Careful change keeps the change's approval on a base its record does not
 * name only when that base is another task's version that, as the repair is
 * declared, a merge approval of that task puts into the branch the change
 * merges into - one that covers the version, stands or was spent by its
 * merge, and names this project's address and a request into that branch, of
 * a task that is open or closed with its work merged. A repair is read from
 * its new base, so any other version would bring in work nobody approved
 * there.
 *
 * A bounded check: every project, version, approval, close and destination
 * below, 972 cases, each a crewmate's own declaration through the check
 * service, over the record's real writers. The expected answer is typed from
 * the rule for each value, never read from the code. Git's reading of the
 * lineage is a stand-in that finds the approved work unchanged
 * (`repairLineage.bounded.test.ts` owns it), so only the base decides.
 */

// This file chains real git and is not about the utility-QoS clamp, so what
// the product spawns runs at this run's own priority (tests/helpers/unclampedQos.ts).
vi.mock("../utilityQos", async (importOriginal) =>
  (await import("../../../tests/helpers/unclampedQos")).unclampedQos(importOriginal),
);

// Integration budget (docs/test-cohorts/repair-base-check.md): 972 declarations in one test.
vi.setConfig({ testTimeout: 60_000 });

const ORIGIN = "https://github.com/acme/meter.git";
const REFUSED = "could not verify the repaired head and its base at the approved destination";

/** Whose project the other task's version is in. */
const PROJECTS = { "this project": true, "another project": false };
/** What the version is to the other task's approval. */
const VERSIONS = {
  "the version it approved": true,
  "a repair it accepted": true,
  "a later push it does not cover": false,
};
const APPROVALS = {
  none: false,
  standing: true,
  consumed: true,
  revoked: false,
  invalidated: false,
  superseded: false,
};
/** Whether the other task is open or closed with its work merged, which a dropped one never is. */
const CLOSES = { live: true, merged: true, dropped: false };
/** Where the other task's change merges; the declaring change goes into the default branch, main. */
const DESTINATIONS = {
  "the default branch": true,
  "a pull request into main": true,
  "a branch of its own": false,
  "a pull request into a release branch": false,
  "the project's former address": false,
  // The branch's row follows the request the task opened since, so where the approved one goes is
  // read from the reviewed request the approval kept, or from the row a merged request keeps.
  "a release request, before one into main": false,
  "a request into main, before a release one": "once it merged",
  "a reviewed release request, before one into main": false,
  "a reviewed request into main, before a release one": true,
};
const names = <T extends object>(values: T) => Object.keys(values) as (keyof T & string)[];

/** The declaring changes' pushed branches and the default branch, which moved past every base. */
class PushedBranches extends FakeForge {
  override change = null;
  async branchHead(branch: string): Promise<string> {
    return branch === "main" ? "mainmovedon" : branch.replace("inf/own-", "repaired-");
  }
}

function world() {
  const db = freshDatabase();
  const tasks = new TaskService({ db, now: () => 1_000, strict: true });
  const dir = scratchDir("infinitary-repair-base-");
  for (const [id, path, origin] of [
    ["meter", dir, ORIGIN],
    ["gauge", scratchDir("infinitary-repair-base-"), "https://github.com/acme/gauge.git"],
  ] as const)
    seedProject(db, { id, name: id, path, origin, delivery: "queue-pr" });
  const service = createChangeDelivery({
    tasks,
    repos: new RepoRegistry(db, dir),
    forgeFor: () => new PushedBranches(),
    validateRange: async () => {},
    // A declaration also looks up the branch its work goes into, for the lineage alone. Git finds
    // none in a scratch folder, and only after seven reads, so 972 of them outran this test's budget.
    workspace: {
      reviewChangeReading: async () => null,
      taskReviewBase: async () => "refs/remotes/origin/main",
    },
    lineageFacts: async () => ({
      known: true,
      toHeadHere: true,
      baseInTo: true,
      approvedPaths: ["src/meter.ts"],
      repairedPaths: ["src/meter.ts"],
    }),
  });
  return { tasks, service, dir };
}

type Case = {
  project: keyof typeof PROJECTS;
  version: keyof typeof VERSIONS;
  approval: keyof typeof APPROVALS;
  close: keyof typeof CLOSES;
  destination: keyof typeof DESTINATIONS;
};

/** An approval as the app records one: its target names the project's address and the request. */
function approvalOf(
  id: string,
  target: { repoId: string; owner?: string; branch: string; prNumber?: number },
  over: Partial<MergeAuthorization>,
): MergeAuthorization {
  const approval = standingApproval();
  const { prNumber: _number, ...place } = approval.target;
  return {
    ...approval,
    id,
    target: { ...place, owner: "acme", name: target.repoId, ...target },
    ...over,
  };
}

const RELEASE = "release/2";

/** The request each destination was approved for, and the one its task has opened since. */
const REQUESTS: Partial<
  Record<
    keyof typeof DESTINATIONS,
    { number: number; base: string; reviewed?: true; since?: { number: number; base: string } }
  >
> = {
  "a pull request into main": { number: 31, base: "main" },
  "a pull request into a release branch": { number: 31, base: RELEASE },
  "a release request, before one into main": {
    number: 23,
    base: RELEASE,
    since: { number: 24, base: "main" },
  },
  "a request into main, before a release one": {
    number: 23,
    base: "main",
    since: { number: 24, base: RELEASE },
  },
  "a reviewed release request, before one into main": {
    number: 23,
    base: RELEASE,
    reviewed: true,
    since: { number: 24, base: "main" },
  },
  "a reviewed request into main, before a release one": {
    number: 23,
    base: "main",
    reviewed: true,
    since: { number: 24, base: RELEASE },
  },
};

/** The other task's change, with the version the repair sits on and the approval it had. */
function other(tasks: TaskService, dir: string, n: number, at: Case): void {
  const id = `other-${n}`;
  const branch = `inf/${id}`;
  const repoId = at.project === "this project" ? "meter" : "gauge";
  const base = `base-${n}`;
  const request = REQUESTS[at.destination];
  seedTask(tasks, {
    id,
    title: "Export the meter",
    status: "completed",
    repoId,
    repoDir: dir,
    branch,
    ...(at.destination === "a branch of its own"
      ? { shape: { kind: "implement", into: RELEASE } }
      : {}),
  });
  const approvedHead = at.version === "the version it approved" ? base : `first-${n}`;
  const review: MergeReview | undefined = request?.reviewed && {
    id: `mr${n}`,
    kind: "github",
    host: "github.com",
    owner: "acme",
    name: repoId,
    number: request.number,
    headSha: approvedHead,
    base: request.base,
    branch,
    method: "squash",
    title: "feat: export the meter",
    at: 1,
  };
  seedDelivery(tasks, id, {
    headSha: base,
    ...(request ? { prNumber: request.number, prBase: request.base } : {}),
    ...(at.approval === "none"
      ? {}
      : {
          mergeAuthorization: approvalOf(
            `approval-${id}`,
            {
              repoId,
              branch,
              ...(request ? { prNumber: request.number } : {}),
              ...(at.destination === "the project's former address" ? { owner: "acme-old" } : {}),
            },
            {
              approvedHead,
              status: at.approval,
              ...(at.approval === "consumed"
                ? {
                    receipt: {
                      head: at.version === "a later push it does not cover" ? approvedHead : base,
                      sha: `merged-${n}`,
                      at: 3,
                    },
                  }
                : {}),
              ...(review ? { review } : {}),
              lineage:
                at.version === "a repair it accepted"
                  ? [
                      {
                        fromHead: approvedHead,
                        toHead: base,
                        newBase: "mainearlier",
                        impact: "none",
                        changedPaths: [],
                        evidence: "brought up to date with the default branch",
                        validation: "the unit tests",
                        generation: 1,
                        at: 2,
                      },
                    ]
                  : [],
            },
          ),
        }),
  });
  if (request?.since)
    seedDelivery(tasks, id, {
      headSha: `next-${n}`,
      prNumber: request.since.number,
      prBase: request.since.base,
    });
  if (at.close === "merged") tasks.close(id, { status: "done", reason: "merged", actor: "host" });
  if (at.close === "dropped")
    tasks.close(id, { status: "dropped", reason: "discarded", actor: "captain" });
}

/** The approved Careful change, whose record names no base, with its repair pushed onto `base-n`. */
function own(tasks: TaskService, dir: string, n: number): string {
  const id = `own-${n}`;
  const branch = `inf/${id}`;
  const head = `approved-${n}`;
  seedTask(tasks, {
    id,
    title: "Ship the meter",
    status: "completed",
    repoId: "meter",
    repoDir: dir,
    branch,
  });
  tasks.updateFields(id, { policies: { rigor: "reviewed" } }, "firstmate");
  const proof = noSurfaceProof(head);
  seedDelivery(tasks, id, {
    headSha: head,
    reviewSha: head,
    reviewVerdict: "pass",
    liveValidation: proof,
    mergeAuthorization: approvalOf(
      `approval-${id}`,
      { repoId: "meter", branch },
      { approvedHead: head },
    ),
    carefulApprovals: [
      {
        offerId: "offer-1",
        at: 1,
        target: { repoId: "meter", origin: ORIGIN, branch },
        head,
        reviewHead: head,
        proofHead: head,
        proofRevision: 1,
        scenarioRevision: proof.scenarioRevision,
        scope: "same-change",
      },
    ],
  });
  return id;
}

it("keeps a Careful change's approval on another task's version only where that task's merge approval puts it in, in every bounded case", async () => {
  const { tasks, service, dir } = world();
  const cases = names(PROJECTS).flatMap((project) =>
    names(VERSIONS).flatMap((version) =>
      names(APPROVALS).flatMap((approval) =>
        names(CLOSES).flatMap((close) =>
          names(DESTINATIONS).map(
            (destination): Case => ({ project, version, approval, close, destination }),
          ),
        ),
      ),
    ),
  );
  const wrong: string[] = [];
  let kept = 0;
  for (const [n, at] of cases.entries()) {
    other(tasks, dir, n, at);
    const id = own(tasks, dir, n);
    const conflictRepair: MergeRepairDeclaration = {
      fromHead: `approved-${n}`,
      toHead: `repaired-${n}`,
      newBase: `base-${n}`,
      impact: "none",
      changedPaths: [],
      evidence: "moved onto the export's version with the change as it was approved",
      validation: "the unit tests",
    };
    const answer = await service.checkTool.checkForCrew(id, { conflictRepair });
    const expected =
      PROJECTS[at.project] &&
      VERSIONS[at.version] &&
      APPROVALS[at.approval] &&
      CLOSES[at.close] &&
      (DESTINATIONS[at.destination] === "once it merged"
        ? at.approval === "consumed"
        : DESTINATIONS[at.destination]);
    const record = tasks.get(id);
    const covers =
      record?.delivery?.mergeAuthorization?.lineage.at(-1)?.toHead === `repaired-${n}` &&
      currentCarefulApproval(record)?.repair?.toHead === `repaired-${n}`;
    if (covers) kept++;
    if (covers !== expected || answer.includes(REFUSED) === expected)
      wrong.push(
        `${Object.values(at).join(", ")}: expected ${expected ? "kept" : "refused"}, got ${answer.split("\n")[0]}`,
      );
  }
  expect(wrong.slice(0, 5)).toEqual([]);
  expect(cases).toHaveLength(972);
  expect(kept).toBe(28);
});
