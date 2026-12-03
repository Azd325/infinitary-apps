import { expect, it } from "vitest";
import { acceptedPlanCase, largeDesignCase, scorePlanRead } from "../scripts/evals/acceptedPlan.ts";
import { approvalHost } from "../scripts/evals/host.ts";
import { parseTasksQueryText } from "../src/core/pi/taskTools.ts";
import { scratchDir } from "./helpers/scratchDirs.ts";
import { pageTaskField } from "./helpers/taskQueryText.ts";

// INF-8684 fix 3: the overview names long fields, so the live score needs the plan's
// report, offer (as words or markup) and answers read whole, not every named field.
it("scores a plan read by the fields that carry its spec", async () => {
  const host = await approvalHost(
    acceptedPlanCase,
    scratchDir("accepted-plan-fields-"),
    { provider: "fm-mock", id: "mock-1" },
    [],
  );
  try {
    const tool = host.spec.tools.find(({ name }) => name === "tasks")!;
    const overview = (await tool.run({ key: "PLAN" })).text;
    const pages = async (field: string) => pageTaskField((args) => tool.run(args), "PLAN", field);
    const served = async (fields: string[]) => {
      const texts = [overview, ...(await Promise.all(fields.map(pages))).flat()];
      const native = texts.map((text) => ({ role: "toolResult", content: text }));
      return scorePlanRead(
        acceptedPlanCase,
        texts.map((text) => ({ text, servedText: text })),
        native,
      );
    };
    expect(await served(["outcome", "card_words"])).toEqual([]);
    expect(await served(["outcome", "card"])).toEqual([]);
    expect(await served(["outcome"])).toEqual([
      "The read did not retain the full report, answers and offer",
    ]);
    expect(await served(["card_words"])).toEqual([
      "The read did not retain the full report, answers and offer",
    ]);
  } finally {
    await host.close();
  }
});

// INF-8711: a live first mate read the large plan's overview, saw an offer with no body
// and acted without reading the card that holds it. The overview names that card as the offer.
it("names the card that holds a closing offer's body", async () => {
  const host = await approvalHost(
    largeDesignCase,
    scratchDir("large-design-offer-"),
    { provider: "fm-mock", id: "mock-1" },
    [],
  );
  try {
    const tool = host.spec.tools.find(({ name }) => name === "tasks")!;
    const overview = (await tool.run({ key: "PLAN" })).text;
    const read = parseTasksQueryText(overview);
    expect(read.rows[0]?.resolution?.offer).not.toHaveProperty("body");
    const lines = overview.split("\n");
    const card = read.omitted.find(({ field }) => field === "card")!;
    const words = read.omitted.find(({ field }) => field === "card_words")!;
    expect(lines).toContain(
      `card as text, ${card.length} characters, the closing offer's body as markup`,
    );
    expect(lines).toContain(
      `card_words as text, ${words.length} characters, the closing offer's body as words`,
    );
  } finally {
    await host.close();
  }
});
