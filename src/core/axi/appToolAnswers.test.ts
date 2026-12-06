import { decode } from "@toon-format/toon";
import { describe, expect, it } from "vitest";
import { TASKS_QUERY_TOOL } from "../pi/taskTools";
import { bindTool } from "../session/tools";
import { CardStore } from "../storage/cardStore";
import { openInMemoryDatabase } from "../storage/db";
import { seedTask } from "../tasks/seedTask";
import { queryTasks } from "../tasks/taskQuery";
import { TaskService } from "../tasks/taskService";
import { shapeAppToolAnswer } from "./appToolAnswers";
import {
  type AppToolConnection,
  appToolAxi,
  type BridgeToolSpec,
  renderAppToolReply,
} from "./appToolCommands";
import { runTaskAxiCli } from "./cli";

async function runCli(
  cli: ReturnType<typeof appToolAxi>,
  argv: string[],
): Promise<{ stdout: string; exitCode: number }> {
  let stdout = "";
  const prevExitCode = process.exitCode;
  process.exitCode = 0;
  try {
    await runTaskAxiCli(cli, argv, {
      write: (chunk) => {
        stdout += chunk;
      },
    });
    return { stdout, exitCode: Number(process.exitCode ?? 0) };
  } finally {
    process.exitCode = prevExitCode;
  }
}

function renderAndDecode(
  command: string,
  verb: string,
  toolName: string,
  params: Record<string, unknown>,
  rawText: string,
): { output: string; decoded: Record<string, unknown> } {
  const output = renderAppToolReply(
    command,
    verb,
    { kind: "answer", answer: { text: rawText } },
    [],
    { toolName, params },
  );
  const decoded = decode(output) as Record<string, unknown>;
  return { output, decoded };
}

describe("appToolAnswers AXI output shaping", () => {
  it("shapes tasks key overview: omits closed card offer body and long fields with sizes, keeps closing decision facts", () => {
    const bigOfferBody = `<p>${"Detailed plan explanation. ".repeat(300)}</p>`;
    const bigBrief = "Goal and constraints. ".repeat(150);
    const bigReports = [{ event: 1, text: "Long verified report. ".repeat(80) }];
    const bigCardWords = "Plain words of the closed offer card. ".repeat(120);
    const rawRow = {
      key: "INF-9584",
      task_id: "a20c9657",
      status: "done",
      title: "Plan converting almost all crewmate tools into an AXI",
      project: "INF",
      policies: {
        delivery: { value: "queue-pr", source: "project" },
        autonomy: { value: false, source: "project" },
        rigor: { value: "reviewed", source: "task", requested: "reviewed" },
        revision: 1,
      },
      goal: "Design a holistic plan to convert crewmate app tools into AXI commands.",
      brief: bigBrief,
      reports: bigReports,
      card_words: bigCardWords,
      resolution: {
        action: "approve",
        actionLabel: "Approve and build",
        answers: { commands: "replace", stay: "none", eval: "smoke" },
        note: "Turn on in alpha first.",
        resolvedAt: "2026-12-06T00:10:00.000Z",
        card: { id: "card-a20c9657-plan", title: "Plan", body: bigOfferBody },
        offer: {
          id: "card-a20c9657-plan",
          title: "Plan",
          actions: [{ id: "approve", label: "Approve and build" }],
          body: bigOfferBody,
        },
      },
    };
    const rawText = [
      "1 of 1 matching task:",
      "An overview: each field below is one read away with field; nextOffset continues it.",
      "card as text, 14000 characters, the closing offer's body as markup",
      JSON.stringify([rawRow], null, 2),
    ].join("\n");

    const { output, decoded } = renderAndDecode(
      "infinitary-task-axi",
      "tasks",
      "tasks",
      { key: "INF-9584" },
      rawText,
    );

    expect(output.length).toBeLessThan(rawText.length * 0.25);
    expect(decoded.key).toBe("INF-9584");
    expect(decoded.status).toBe("done");
    expect(decoded.policies).toEqual({
      delivery: "queue-pr",
      autonomy: false,
      rigor: "reviewed",
      revision: 1,
    });
    // Closing decision facts stay visible while the closed card offer body is omitted with its size.
    const resolution = decoded.resolution as Record<string, unknown>;
    expect(resolution.action).toBe("approve");
    expect(resolution.actionLabel).toBe("Approve and build");
    expect(resolution.answers).toEqual({ commands: "replace", stay: "none", eval: "smoke" });
    expect(resolution.note).toBe("Turn on in alpha first.");
    const offer = resolution.offer as Record<string, unknown>;
    expect(offer.body).toBeUndefined();
    expect(offer.body_chars).toBe(bigOfferBody.length);
    const card = resolution.card as Record<string, unknown>;
    expect(card.body).toBeUndefined();
    expect(card.body_chars).toBe(bigOfferBody.length);

    expect(decoded.brief).toBeUndefined();
    expect(decoded.reports).toBeUndefined();
    expect(decoded.card_words).toBeUndefined();

    const omitted = decoded.omitted as Array<{ field: string; as: string; chars: number }>;
    expect(decoded.omitted_count).toBe(omitted.length);
    const byField = new Map(omitted.map((entry) => [entry.field, entry]));
    expect(byField.get("brief")).toMatchObject({ as: "text", chars: bigBrief.length });
    expect(byField.get("reports")).toMatchObject({
      as: "json",
      chars: JSON.stringify(bigReports).length,
    });
    expect(byField.get("card_words")).toMatchObject({ as: "text", chars: bigCardWords.length });
    expect(byField.get("card")).toMatchObject({ as: "text", chars: 14000 });
    expect(byField.get("resolution")).toBeDefined();

    const help = decoded.help as string[];
    expect(help.some((line) => line.includes("--key INF-9584 --field"))).toBe(true);
    expect(help.some((line) => line.includes("--card card-a20c9657-plan"))).toBe(true);
  });

  it("shapes tasks list with aggregates first, compact rows, pagination cursor, and definitive empty line", () => {
    const rawList = [
      "4 of 12 matching tasks:",
      JSON.stringify(
        [
          {
            key: "INF-1",
            status: "open",
            title: "First",
            waiting: "Waiting for start",
            goal: "Drop me",
          },
          { key: "INF-2", status: "running", title: "Second", policies: { revision: 0 } },
          { key: "INF-3", status: "open", title: "Third" },
          { key: "INF-4", status: "done", title: "Fourth", closed_reason: "Merged" },
        ],
        null,
        2,
      ),
      'More: read with next "cur-2" for the next page.',
    ].join("\n");

    const { decoded } = renderAndDecode("infinitary-task-axi", "tasks", "tasks", {}, rawList);
    expect(decoded.shown).toBe(4);
    expect(decoded.total).toBe(12);
    expect(decoded.next).toBe("cur-2");
    expect(decoded.by_status).toEqual({ open: 2, running: 1, done: 1 });
    const rows = decoded.tasks as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(4);
    expect(rows[0]).toEqual({
      key: "INF-1",
      status: "open",
      title: "First",
      waiting: "Waiting for start",
    });
    expect(rows[1]).toEqual({ key: "INF-2", status: "running", title: "Second" });
    expect((decoded.help as string[]).some((line) => line.includes("--next cur-2"))).toBe(true);

    const empty = renderAndDecode("infinitary-task-axi", "tasks", "tasks", {}, "No tasks match.");
    expect(empty.decoded.matching).toBe(0);
    expect(empty.decoded.tasks).toBe("0 matching tasks");
  });

  it("shapes tasks --field pages and --projects reads", () => {
    const jsonField = `field reports as json, offset 1, nextOffset none, length 29\n[{"event":1,"text":"Verified"}]`;
    const { decoded: fieldDecoded } = renderAndDecode(
      "infinitary-task-axi",
      "tasks",
      "tasks",
      { key: "INF-1", field: "reports" },
      jsonField,
    );
    expect(fieldDecoded.field).toBe("reports");
    expect(fieldDecoded.count).toBe(1);
    expect(fieldDecoded.value).toEqual([{ event: 1, text: "Verified" }]);

    const partialText = "field brief as text, offset 1, nextOffset 11, length 50\n0123456789";
    const { decoded: partialDecoded } = renderAndDecode(
      "infinitary-task-axi",
      "tasks",
      "tasks",
      { key: "INF-1", field: "brief" },
      partialText,
    );
    expect(partialDecoded.nextOffset).toBe(11);
    expect(partialDecoded.value).toBe("0123456789");
    expect(
      (partialDecoded.help as string[]).some((l) => l.includes("--field brief --offset 11")),
    ).toBe(true);

    const emptyProjects = renderAndDecode(
      "infinitary-task-axi",
      "tasks",
      "tasks",
      { projects: true },
      "No projects.",
    );
    expect(emptyProjects.decoded.count).toBe(0);
    expect(emptyProjects.decoded.projects).toBe("0 projects");
  });

  it("shapes read_workflow short run reads with job aggregates, failed job hint, and empty-jobs line", () => {
    const rawRun = [
      "phone",
      "state: completed, failure",
      "version: 5548f702da5f0521649c167826b69a0377791cdb",
      "attempt: 1",
      "link: https://github.com/o/r/actions/runs/46965",
      "jobs: 3",
      "101 Check request — completed, success",
      '102 Phone checks — completed, failure — failed at "Read and recover"',
      "103 Export — completed, skipped",
      "The run has ended; no wake will come for this reading.",
    ].join("\n");

    const { decoded } = renderAndDecode(
      "infinitary-forge-axi",
      "workflow",
      "read_workflow",
      { runId: 46965 },
      rawRun,
    );
    expect(decoded.run).toBe("phone");
    expect(decoded.state).toBe("completed, failure");
    expect(decoded.version).toBe("5548f702da5f0521649c167826b69a0377791cdb");
    expect(decoded.jobs_by_state).toEqual({
      "completed, success": 1,
      "completed, failure": 1,
      "completed, skipped": 1,
    });
    expect(decoded.jobs).toEqual([
      { id: 101, name: "Check request", state: "completed, success" },
      { id: 102, name: "Phone checks", state: "completed, failure", failed_at: "Read and recover" },
      { id: 103, name: "Export", state: "completed, skipped" },
    ]);
    expect(decoded.watch).toContain("The run has ended");
    expect(
      (decoded.help as string[]).some((line) => line.includes("--run-id 46965 --job-id 102")),
    ).toBe(true);

    const emptyRun = [
      "ci",
      "state: queued",
      "version: abc123",
      "attempt: 1",
      "link: https://github.com/o/r/actions/runs/9",
      "jobs: 0",
      "The app watches this run.",
    ].join("\n");
    const emptyDecoded = renderAndDecode(
      "infinitary-forge-axi",
      "workflow",
      "read_workflow",
      { runId: 9 },
      emptyRun,
    ).decoded;
    expect(emptyDecoded.jobs).toBe("0 jobs");
  });

  it("shapes read_workflow job logs: summarizes passing steps and keeps failed steps and log window", () => {
    const steps = Array.from({ length: 30 }, (_, i) => ({
      name: i === 24 ? "Run unit tests" : `Step ${i + 1}`,
      status: "completed",
      conclusion: i === 24 ? "failure" : "success",
      number: i + 1,
      started_at: "2026-12-05T20:16:32Z",
      completed_at: "2026-12-05T20:16:35Z",
    }));
    const rawLog = JSON.stringify(
      {
        run: {
          id: 47563,
          name: "batch",
          headSha: "b53b4e9d73c7d4f8d6dbd1ff08d0fb66fa42e2c1",
          branch: "infinitary-batch/3badcc90",
          attempt: 1,
          status: "in_progress",
          conclusion: null,
          url: "https://github.com/o/r/actions/runs/47563",
          startedAt: 1796501144000,
        },
        job: {
          id: 145809,
          runId: 47563,
          headSha: "b53b4e9d73c7d4f8d6dbd1ff08d0fb66fa42e2c1",
          attempt: 1,
          name: "Desktop journeys",
          status: "completed",
          conclusion: "failure",
          steps,
        },
        offset: 1,
        nextOffset: 3,
        totalLines: 120,
        longLinesClipped: false,
        lines: ["line 1", "FAIL tests/a.test.ts"],
      },
      null,
      2,
    );

    const { output, decoded } = renderAndDecode(
      "infinitary-forge-axi",
      "workflow",
      "read_workflow",
      { runId: 47563, jobId: 145809 },
      rawLog,
    );
    expect(output.length).toBeLessThan(rawLog.length * 0.35);
    expect(decoded.steps_total).toBe(30);
    expect(decoded.steps_by_state).toEqual({
      "completed, success": 29,
      "completed, failure": 1,
    });
    expect(decoded.notable_steps).toEqual([
      { number: 25, name: "Run unit tests", state: "completed, failure" },
    ]);
    expect(decoded.window).toBe("1-2 of 120");
    expect(decoded.nextOffset).toBe(3);
    expect(decoded.lines).toEqual(["line 1", "FAIL tests/a.test.ts"]);
    expect(
      (decoded.help as string[]).some((l) =>
        l.includes("--run-id 47563 --job-id 145809 --offset 3"),
      ),
    ).toBe(true);
  });

  it("shapes check_change: drops duplicate bullets, puts aggregates first, and handles 0 checks", () => {
    const rawCheck = [
      "Diagnosis recorded with evidence.",
      "the pushed branch inf/fix-foo head 5548f702",
      `facts: ${JSON.stringify({
        change: { id: "3e63919a", base: "main" },
        headSha: "5548f702",
        currentHead: "5548f702",
        moved: false,
        mergeable: null,
        readiness: null,
        mergeableState: null,
        complete: true,
        problem: null,
        repairChecksNotInReading: [],
        checks: [
          {
            name: "Code checks (Linux)",
            state: "passed",
            status: "completed",
            conclusion: "success",
            startedAt: 1796243481000,
            finishedAt: 1796243500000,
            run: 46964,
            workflow: 42421,
            event: "push",
          },
          {
            name: "Unit tests (Linux)",
            state: "failed",
            status: "completed",
            conclusion: "failure",
            startedAt: 1796243481000,
            finishedAt: 1796243510000,
            run: 46964,
            workflow: 42421,
            event: "push",
          },
        ],
        main: null,
      })}`,
      "- Code checks (Linux): completed / success",
      "- Unit tests (Linux): completed / failure",
      "The app is watching these checks.",
    ].join("\n");

    const { output, decoded } = renderAndDecode(
      "infinitary-change-axi",
      "check",
      "check_change",
      {},
      rawCheck,
    );
    expect(output.length).toBeLessThan(rawCheck.length * 0.65);
    expect(decoded.notice).toBe("Diagnosis recorded with evidence.");
    expect(decoded.headSha).toBe("5548f702");
    expect(decoded.checks_total).toBe(2);
    expect(decoded.checks_by_state).toEqual({ passed: 1, failed: 1 });
    expect(decoded.checks).toEqual([
      { name: "Code checks (Linux)", state: "passed", run: 46964 },
      { name: "Unit tests (Linux)", state: "failed", run: 46964 },
    ]);
    expect(decoded.note).toBe("The app is watching these checks.");
    expect(
      (decoded.help as string[]).some((l) =>
        l.includes("infinitary-forge-axi workflow --run-id 46964"),
      ),
    ).toBe(true);

    const emptyCheck = [
      "the pushed branch inf/empty head abc",
      `facts: ${JSON.stringify({
        change: { id: "c1", base: null },
        headSha: "abc",
        currentHead: "abc",
        moved: false,
        mergeable: null,
        readiness: null,
        mergeableState: null,
        complete: true,
        problem: null,
        repairChecksNotInReading: [],
        checks: [],
        main: null,
      })}`,
      "No check has started at this version.",
    ].join("\n");
    const emptyDecoded = renderAndDecode(
      "infinitary-change-axi",
      "check",
      "check_change",
      {},
      emptyCheck,
    ).decoded;
    expect(emptyDecoded.checks_total).toBe(0);
    expect(emptyDecoded.checks).toBe("0 checks");
  });

  it("shapes github_read, github_write, download_artifact, knowledge, and note_progress", () => {
    const rawRead = JSON.stringify({
      status: 200,
      ok: true,
      requestId: "REQ-1",
      rateLimit: { remaining: 4900, resetAt: "2026-12-06T01:00:00Z" },
      nextPath: "/repos/o/r/issues?page=2",
      body: [],
    });
    const readDecoded = renderAndDecode(
      "infinitary-forge-axi",
      "read",
      "github_read",
      { path: "/repos/o/r/issues" },
      rawRead,
    ).decoded;
    expect(readDecoded.status).toBe(200);
    expect(readDecoded.count).toBe(0);
    expect(readDecoded.items).toBe("0 items");
    expect(readDecoded.requestId).toBeUndefined();
    expect(readDecoded.rateLimit).toBeUndefined();
    expect((readDecoded.help as string[])[0]).toContain("/repos/o/r/issues?page=2");

    const rawWrite = `${JSON.stringify({
      status: 200,
      ok: true,
      requestId: "REQ-2",
      rateLimit: { remaining: 45, resetAt: "2026-12-06T01:00:00Z" },
      nextPath: null,
      body: { workflow_run_id: 99 },
    })}\n\nThe app watches run 99 every minute.`;
    const writeDecoded = renderAndDecode(
      "infinitary-forge-axi",
      "write",
      "github_write",
      { method: "POST", path: "/repos/o/r/actions/workflows/ci.yml/dispatches" },
      rawWrite,
    ).decoded;
    expect(writeDecoded.rateLimit).toEqual({ remaining: 45, resetAt: "2026-12-06T01:00:00Z" });
    expect(writeDecoded.body).toEqual({ workflow_run_id: 99 });
    expect(writeDecoded.watch).toContain("The app watches run 99");

    const rawArtifactList = [
      "logs (artifact 55) from ci run 12, version deadbeef",
      "archive: 1024 bytes; files: 2, 512 bytes packed",
      "each line: packed bytes (what saving it reads), unpacked bytes, path",
      "files 1-2 of 2",
      "200 400 a.log",
      "312 800 dir/b.log",
    ].join("\n");
    const artDecoded = renderAndDecode(
      "infinitary-forge-axi",
      "artifact",
      "download_artifact",
      { runId: 12, artifactId: 55, list: true },
      rawArtifactList,
    ).decoded;
    expect(artDecoded.files_total).toBe(2);
    expect(artDecoded.files).toEqual([
      { packed: 200, unpacked: 400, path: "a.log" },
      { packed: 312, unpacked: 800, path: "dir/b.log" },
    ]);

    const emptyKnowledge = renderAndDecode(
      "infinitary-knowledge-axi",
      "search",
      "knowledge",
      { action: "search", query: "nope" },
      'No knowledge matched "nope" in personal. Try other words or an alias.',
    ).decoded;
    expect(emptyKnowledge.matches).toBe(0);
    expect(emptyKnowledge.entries).toBe("0 matching entries");

    const plainProgress = renderAndDecode(
      "infinitary-task-axi",
      "progress",
      "note_progress",
      { text: "Done" },
      "Noted on your task's timeline.",
    ).decoded;
    expect(plainProgress.noted).toBe(true);
    expect(Array.isArray(plainProgress.help)).toBe(true);

    const planProgress = shapeAppToolAnswer(
      "infinitary-task-axi",
      "progress",
      "note_progress",
      { text: "Step 2" },
      'Noted on your task\'s timeline; your saved plan, sent 5m ago, reads 1 of 2 · Build: [{"label":"Plan","short":"Plan","state":"done"},{"label":"Build","short":"Build","state":"current"}]. If an item has moved, send the whole list with your next note.',
    );
    expect(planProgress.data.noted).toBe(true);
    expect(planProgress.data.plan_progress).toBe("1 of 2 · Build");
    expect(planProgress.data.plan).toHaveLength(2);
  });

  it("keeps direct TASKS_QUERY_TOOL output unchanged while command output omits long closed offer body and supports --field read", async () => {
    const db = openInMemoryDatabase();
    try {
      const tasks = new TaskService({ db });
      const cards = new CardStore(db);
      const longOffer = `<p>${"Long plan body content for offer card. ".repeat(120)}</p>`;
      const record = seedTask(tasks, {
        id: "t-offer-1",
        title: "Plan with long offer",
        status: "completed",
      });
      cards.upsert({
        id: "card-t-offer-1-plan",
        taskId: record.id,
        author: "crewmate",
        priority: 1,
        title: "Plan card",
        meta: "",
        body: longOffer,
        actions: [{ id: "approve", label: "Approve", default: true }],
        status: "ready",
        createdAt: 1000,
      });
      cards.resolve("card-t-offer-1-plan", "approve", [
        { name: "mode", values: ["fast"], changed: true },
      ]);

      const cardWordsText = `Plain text of offer. ${"Details here. ".repeat(120)}`;
      const tool = bindTool(TASKS_QUERY_TOOL, {
        onQueryTasks: (input) =>
          queryTasks(
            tasks,
            input,
            () => undefined,
            () => cards.get("card-t-offer-1-plan")?.body,
            () => cards.resolutionOf("card-t-offer-1-plan"),
            { cardWords: () => cardWordsText },
          ),
      });

      // Direct tool call keeps today's exact format (heading + overview note + raw JSON array).
      const directResult = await tool.run({ key: record.key });
      expect(directResult.text.startsWith("1 of 1 matching task:\n")).toBe(true);
      expect(directResult.text).toContain('"policies": {');
      expect(directResult.text).toContain("card_words as text,");

      // Command call through appToolAxi shapes the overview into compact TOON.
      const spec: BridgeToolSpec = {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters as unknown as Record<string, unknown>,
      };
      const connect = async (): Promise<AppToolConnection> => ({
        call: async (_cmd, _op, input) => {
          const out = await tool.run(
            (input as { params: Record<string, unknown> }).params as never,
          );
          return { kind: "answer", answer: { text: out.text } };
        },
      });
      const cli = appToolAxi("infinitary-task-axi", [spec], "0.0.0-test", connect);

      const overview = await runCli(cli, ["tasks", "--key", record.key]);
      expect(overview.exitCode).toBe(0);
      expect(overview.stdout.length).toBeLessThan(directResult.text.length);
      const overviewDecoded = decode(overview.stdout) as Record<string, unknown>;
      expect(overviewDecoded.key).toBe(record.key);
      expect(overviewDecoded.card_words).toBeUndefined();
      expect(overviewDecoded.omitted_count).toBeGreaterThanOrEqual(2);
      expect((overviewDecoded.resolution as Record<string, unknown>).action).toBe("approve");
      expect((overviewDecoded.resolution as Record<string, unknown>).answers).toEqual([
        { name: "mode", values: ["fast"], changed: true },
      ]);

      // Omitted card_words is one --field read away and returns the full content.
      const fieldRead = await runCli(cli, ["tasks", "--key", record.key, "--field", "card_words"]);
      expect(fieldRead.exitCode).toBe(0);
      const fieldDecoded = decode(fieldRead.stdout) as Record<string, unknown>;
      expect(fieldDecoded.field).toBe("card_words");
      expect(fieldDecoded.value).toBe(cardWordsText);
    } finally {
      db.close();
    }
  });
});
