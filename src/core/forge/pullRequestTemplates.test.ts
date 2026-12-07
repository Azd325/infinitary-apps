import { describe, expect, it } from "vitest";
import { pullRequestTemplates, templateFolders } from "./pullRequestTemplates";

// Outside request #694: a crewmate's pull request ignored the project's template.
// The places are GitHub's "Creating a pull request template for your repository"
// and "Creating a default community health file", and GitLab's "Description templates".
describe("where a project keeps its pull request template", () => {
  it("takes GitHub's default from .github before the top before docs, in any case", () => {
    const files = [
      "README.md",
      "docs/pull_request_template.md",
      "PULL_REQUEST_TEMPLATE.md",
      ".github/pull_request_template.md",
    ];
    expect(pullRequestTemplates("github", files)).toEqual({
      byDefault: ".github/pull_request_template.md",
      choices: [],
    });
    expect(pullRequestTemplates("github", files.slice(0, 3))).toEqual({
      byDefault: "PULL_REQUEST_TEMPLATE.md",
      choices: [],
    });
    expect(pullRequestTemplates("github", files.slice(0, 2))).toEqual({
      byDefault: "docs/pull_request_template.md",
      choices: [],
    });
  });

  it("takes only the documented file names as GitHub's default", () => {
    expect(
      pullRequestTemplates("github", [
        ".github/pull_request_template.example.md",
        ".github/pull_request_template.md",
      ]),
    ).toEqual({ byDefault: ".github/pull_request_template.md", choices: [] });
  });

  it("offers the files of a GitHub template folder as choices, with .txt counted", () => {
    expect(
      pullRequestTemplates("github", [
        ".github/CODEOWNERS",
        ".github/PULL_REQUEST_TEMPLATE",
        ".github/PULL_REQUEST_TEMPLATE/feature.md",
        ".github/PULL_REQUEST_TEMPLATE/bugfix.txt",
        ".github/ISSUE_TEMPLATE/bug.md",
        "docs/pull_request_template.yml",
      ]),
    ).toEqual({
      choices: [
        ".github/PULL_REQUEST_TEMPLATE/bugfix.txt",
        ".github/PULL_REQUEST_TEMPLATE/feature.md",
      ],
    });
  });

  it("lists a GitHub template folder by the spelling the project uses", () => {
    expect(
      templateFolders("github", ["docs/Pull_Request_Template", "src/pull_request_template"]),
    ).toEqual([".github", "", "docs", "docs/Pull_Request_Template"]);
  });

  it("takes GitLab's Default.md in any case and offers the other Markdown files", () => {
    expect(
      pullRequestTemplates("gitlab", [
        ".gitlab/merge_request_templates/Release.md",
        ".gitlab/merge_request_templates/default.md",
        ".gitlab/merge_request_templates/notes.txt",
        ".gitlab/issue_templates/Default.md",
        ".github/pull_request_template.md",
      ]),
    ).toEqual({
      byDefault: ".gitlab/merge_request_templates/default.md",
      choices: [".gitlab/merge_request_templates/Release.md"],
    });
  });

  it("looks for none where the host documents no template file", () => {
    for (const kind of ["bitbucket", "git", "none"] as const) {
      expect(templateFolders(kind)).toEqual([]);
      expect(pullRequestTemplates(kind, ["pull_request_template.md"])).toEqual({ choices: [] });
    }
  });
});
