import { beforeEach, describe, expect, it, vi } from "vitest";

const git = vi.fn();
const lacking = vi.fn();
vi.mock("../workspace/git", () => ({
  git: (...a: unknown[]) => git(...a),
  NO_LAZY_FETCH: { GIT_NO_LAZY_FETCH: "1" },
}));
vi.mock("../workspace/localFetch", () => ({ lacking: (...a: unknown[]) => lacking(...a) }));
vi.mock("../workspace/changeReading", () => ({ reviewDiffBase: async () => "origin/main" }));

import type { TaskRecord } from "../storage/taskRecords";
import { storyHead } from "./storyHead";

// Outside request #694: a read that failed stays a failure, never a missing checkout.
const HEAD = "a".repeat(40);
const TIP = "b".repeat(40);
const placed = { deviceId: "work-computer" } as TaskRecord;

const measureOf = async (record: TaskRecord) =>
  (
    await storyHead(
      {
        machines: { checkedOut: async () => ({ branch: "fm/t", head: HEAD, dirty: false }) },
        workspace: { branchHead: async () => null },
        branchOf: async () => undefined,
      },
      record,
      undefined,
      "/project",
    )
  ).measure();

describe("storyHead's measure for a copy on another computer", () => {
  beforeEach(() => {
    git.mockReset();
    lacking.mockReset();
    git.mockImplementation(async (_dir: string, args: string[]) =>
      args[0] === "rev-parse" ? `${TIP}\n` : "",
    );
  });

  it("uses the target's tip only where this computer lacks the commit", async () => {
    lacking.mockResolvedValue([HEAD]);
    expect(await measureOf(placed)).toBe(TIP);
    expect(git.mock.calls.some(([, args]) => (args as string[])[0] === "merge-base")).toBe(false);
  });

  it("does not take a failed probe for a missing commit", async () => {
    lacking.mockRejectedValue(new Error("timed out"));
    await expect(measureOf(placed)).rejects.toThrow("timed out");
  });

  it("does not take a failed history read for a missing commit", async () => {
    lacking.mockResolvedValue([]);
    git.mockImplementation(async (_dir: string, args: string[]) => {
      if (args[0] === "merge-base")
        throw Object.assign(new Error("fatal: bad object"), { code: 128 });
      return `${TIP}\n`;
    });
    await expect(measureOf(placed)).rejects.toThrow("bad object");
  });

  it("does not take two histories with no common ancestor for a missing commit", async () => {
    lacking.mockResolvedValue([]);
    git.mockImplementation(async (_dir: string, args: string[]) => {
      if (args[0] === "merge-base") throw Object.assign(new Error("no merge base"), { code: 1 });
      return `${TIP}\n`;
    });
    await expect(measureOf(placed)).rejects.toThrow("no merge base");
  });
});
