export const DEFAULT_PAGE_PATH: string;
export const DEFAULT_REPO: string;
export const DEFAULT_DOCS_ORIGIN: string;
export interface MethodTemplates {
  crewmateLine: string;
  alphaSentence: string;
  issueTemplate: string;
  pullTemplate: string;
  releasedMark: string;
}
export function readMethodTemplates(pagePath?: string): MethodTemplates;
export function renderThankYouBody(options: {
  templates: MethodTemplates;
  itemKind: "issue" | "pull";
  author: string;
  release: string;
  releaseUrl: string;
  reproducedOn?: string;
  prerelease?: boolean;
}): string;
export function renderBugWelcome(options: { author: string; reproducedOn?: string; repo?: string; pagePath?: string }): string;
export function mayWelcomeBug(labels: readonly string[]): boolean;
export interface DraftProblem {
  check: string;
  message: string;
}
export interface DraftCheckResult {
  ok: boolean;
  disposition: string | null;
  problems: DraftProblem[];
}
export function checkDraft(options: {
  draft: string;
  author?: string;
  itemKind?: "issue" | "pull";
  noMark?: boolean;
  prerelease?: boolean;
  thankYou?: boolean;
  release?: string;
  releaseUrl?: string;
  reproducedOn?: string;
  allowAnswerParagraph?: boolean;
  /** Whether the item reads as a bug; its pull-request-welcome reply is then held to the page's words and `labels`. */
  bug?: boolean;
  labels?: readonly string[];
  repo?: string;
  docsOrigin?: string;
  pagePath?: string;
  strategyRef?: string;
  strategyFile?: string;
  strategyQuotes?: readonly string[];
  cwd?: string;
}): DraftCheckResult;
