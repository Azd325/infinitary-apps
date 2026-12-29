import type { ForgeKind } from "@shared/forge";
import { changeHostOf } from "@shared/forgeKinds";
import { appTool } from "../axi/appToolWords";
import { pullRequestTemplates, templateFolders } from "../forge/pullRequestTemplates";
import { git, gitFailure } from "../workspace/git";

/** The files of the folders a host reads templates from, as they stood at `base`. */
async function templateFiles(dir: string, base: string, kind: ForgeKind): Promise<string[]> {
  const list = async (folders: string[]) =>
    (
      await Promise.all(
        folders.map((folder) =>
          git(
            dir,
            [
              "ls-tree",
              "--full-tree",
              "--name-only",
              "-z",
              base,
              ...(folder ? [`${folder}/`] : []),
            ],
            { trim: false },
          ),
        ),
      )
    ).flatMap((listing) => listing.split("\0").filter(Boolean));
  const first = templateFolders(kind);
  const listed = await list(first);
  return [...listed, ...(await list(templateFolders(kind, listed).slice(first.length)))];
}

/** `present` only where a template was found; `words` is empty where none was and says so where the read failed. */
export interface TemplateWords {
  present: boolean;
  words: string;
}

/** What the crewmate is told where the story's base could not be read at all. */
export function unreadableTemplate(kind: ForgeKind, failure: string): TemplateWords {
  // i18n-exempt: served to the crewmate in its instructions and prepare_change's answer
  return {
    present: false,
    words: `Could not read the project's files at the story's base to look for a ${changeHostOf(kind).changeWord} template (${failure}): look for one yourself before the first publication.`,
  };
}

/**
 * What prepare_change and the crewmate's instructions say of the project's pull request template at the
 * story's base, read in the project's own folder `dir`. Empty when there is
 * none; a failed read says so, never that there is none.
 */
export async function templateWords(
  dir: string,
  kind: ForgeKind,
  base: string,
): Promise<TemplateWords> {
  const change = changeHostOf(kind).changeWord;
  let found: ReturnType<typeof pullRequestTemplates>;
  try {
    found = pullRequestTemplates(kind, await templateFiles(dir, base, kind));
  } catch (caught) {
    return unreadableTemplate(kind, gitFailure(caught));
  }
  const { byDefault, choices } = found;
  if (!byDefault && !choices.length) return { present: false, words: "" };
  // Quoted, so a file's name cannot add a line of its own to the answer.
  const named = choices.map((path) => JSON.stringify(path)).join(", ");
  // i18n-exempt: served to the crewmate in prepare_change's answer
  const which = byDefault
    ? `The project has a ${change} template at the story's base, filled in by default: ${JSON.stringify(byDefault)}.${named ? ` Others to choose from: ${named}.` : ""}`
    : `The project has ${change} templates at the story's base to choose from, none filled in by default: ${named}.`;
  // i18n-exempt: served to the crewmate in prepare_change's answer
  const words = `${which} Where the story's own headings do not answer its questions, the answers go in the full story's projectText before the first publication (a short story has none); after it, change them with ${appTool("open_change")} around.`;
  return { present: true, words };
}
