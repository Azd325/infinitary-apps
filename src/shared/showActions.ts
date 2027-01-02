import { z } from "zod";
import type { ActionLine } from "./actions";
import { HERE } from "./deviceNames.ts";
import { terminalShowSchema } from "./personTerminals.ts";
import { settingsShowSchema } from "./settingsShow.ts";
import { TERMINAL_HOME_ID } from "./terminalStep.ts";

/**
 * The built-in Settings sections by id, with the name the window shows each
 * (`src/renderer/src/plugins/builtin`), for the first mate's words. Observe
 * is a development and alpha build's own. What opens is decided where it
 * opens: a section the window offers now, the same check a panel's
 * `point.openSettings` meets, which opens nothing for one it does not offer.
 */
export const SETTINGS_SECTION_NAMES = {
  general: "General",
  appearance: "Appearance",
  panels: "Panels",
  keyboard: "Keyboard",
  projects: "Projects",
  subscriptions: "Intelligence",
  runbooks: "Runbooks",
  usage: "Usage",
  automation: "Automation",
  integrations: "Integrations",
  secrets: "Secrets",
  devices: "Devices",
  // i18n-exempt: the section's name in the first mate's own words, which stay English; the window words its tab from the catalog
  community: "Community",
  observe: "Observe",
} as const;

/**
 * Pointing, as `show-card` points at a card (primitives/app-actions.md):
 * the first mate opens what a panel already can with `point.openTask` and
 * `point.openSettings`. Each changes nothing, and each leaves one feed line
 * saying what it showed.
 */
export const showLines = {
  "show-task": {
    area: "general",
    tier: "asked",
    change: "inf:tasks:show",
    current: "inf:app:healthcheck",
    value: z.strictObject({ task: z.string().trim().min(1).max(64) }),
    line: "Open a task's record in the captain's window when they ask to see it: task is its key (INF-12) or id. It changes nothing and makes no card; show-card brings a card forward instead.",
    alwaysTrail: true,
    toRequest: (v) => [v.task],
    readValue: () => ({}),
    done: (v) => `opened the record of ${String(v.key || v.title)}`,
  },
  "show-settings": {
    area: "general",
    tier: "asked",
    change: "inf:settings:show",
    current: "inf:app:healthcheck",
    value: settingsShowSchema,
    line: `Open Settings in the captain's window on a section when they ask to see it: section is one of ${Object.keys(SETTINGS_SECTION_NAMES).join(", ")} (subscriptions is Intelligence; observe only on a build that has it). A window that does not offer that section opens nothing. item opens one thing there: a project's or repository's id in projects, a computer's id in devices, a page in secrets (decisions, phone, history, copy), an automation's id, or kept:<id> for a kept job, in automation, or reader:<account id> in subscriptions for that account's allowance reader sheet, or a row an open effect's item names, such as inbox in integrations, with its control ringed. It changes nothing; every control there stays the captain's.`,
    alwaysTrail: true,
    toRequest: (v) => [{ section: v.section, ...(v.item ? { item: v.item } : {}) }],
    readValue: () => ({}),
    done: (v) =>
      `asked the window to open Settings → ${SETTINGS_SECTION_NAMES[v.section as keyof typeof SETTINGS_SECTION_NAMES] ?? v.section}`,
  },
  "show-terminal": {
    area: "general",
    tier: "asked",
    change: "inf:terminal:show",
    current: "inf:app:healthcheck",
    value: terminalShowSchema,
    // i18n-exempt: served to the first mate, a model, never shown
    line: `Open the captain's own terminals in their window when they ask for a terminal or a shell of their own: computer is a computer's id from app_state, or this for ${HERE.this}, to have that computer chosen in the list of places; without it their last terminal shows. It starts no shell and types nothing: only the captain opens one, and you can never read or type in it. When work of yours needs a command only the captain can run, that is a step.`,
    alwaysTrail: true,
    toRequest: (v) => [
      v.computer ? { computer: v.computer === "this" ? TERMINAL_HOME_ID : v.computer } : {},
    ],
    readValue: () => ({}),
    // i18n-exempt: the first mate's feed line words, as other lines' done
    done: () => "asked the window to open the terminals",
  },
} as const satisfies Record<string, ActionLine>;
