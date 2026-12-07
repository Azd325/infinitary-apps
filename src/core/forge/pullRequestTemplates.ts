import type { ForgeKind } from "@shared/forge";

/**
 * Where GitHub and GitLab document pull and merge request templates among a
 * project's own files. Templates kept outside them (a GitHub owner's shared
 * `.github` project, GitLab group, instance or settings templates) are not
 * in a clone and are not looked for.
 */

/** GitHub's order of precedence between its three folders; "" is the project's top. */
const GITHUB_FOLDERS = [".github", "", "docs"];
const GITLAB_FOLDER = ".gitlab/merge_request_templates";

export type PullRequestTemplates = {
  /** The one the host fills in by default. */
  byDefault?: string;
  /** The ones the host only offers to choose from. */
  choices: string[];
};

const folderOf = (path: string) => path.slice(0, Math.max(path.lastIndexOf("/"), 0));
const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1).toLowerCase();
const isGithubChoiceFolder = (path: string) =>
  GITHUB_FOLDERS.includes(folderOf(path)) && nameOf(path) === "pull_request_template";

/**
 * The folders whose own files `pullRequestTemplates` reads, given the paths
 * already listed in the folders above them: GitHub matches its template
 * folder's name in any case, so its spelling is only known from a listing.
 */
export function templateFolders(kind: ForgeKind, listed: string[] = []): string[] {
  if (kind === "gitlab") return [GITLAB_FOLDER];
  if (kind !== "github") return [];
  return [...GITHUB_FOLDERS, ...listed.filter(isGithubChoiceFolder)];
}

export function pullRequestTemplates(kind: ForgeKind, files: string[]): PullRequestTemplates {
  const sorted = [...files].sort();
  if (kind === "gitlab") {
    const found = sorted.filter(
      (path) => folderOf(path) === GITLAB_FOLDER && nameOf(path).endsWith(".md"),
    );
    const byDefault = found.find((path) => nameOf(path) === "default.md");
    return {
      ...(byDefault ? { byDefault } : {}),
      choices: found.filter((path) => path !== byDefault),
    };
  }
  if (kind !== "github") return { choices: [] };
  const text = sorted.filter((path) => /\.(md|txt)$/.test(nameOf(path)));
  const byDefault = GITHUB_FOLDERS.flatMap((folder) =>
    text.filter(
      (path) => folderOf(path) === folder && /^pull_request_template\.(md|txt)$/.test(nameOf(path)),
    ),
  )[0];
  return {
    ...(byDefault ? { byDefault } : {}),
    choices: text.filter((path) => isGithubChoiceFolder(folderOf(path))),
  };
}
