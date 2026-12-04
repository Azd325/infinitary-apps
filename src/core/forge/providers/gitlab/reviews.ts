import type { PullReview, PullReviewer } from "@shared/pullReview";
import { isSignInForgeFailure } from "../../forge";

type UserJson = { username?: string } | null | undefined;

/** One of a merge request's reviewers as `GET .../reviewers` lists them, with where their review stands. */
type ReviewerJson = { user?: UserJson; state?: string } | null;

/** A merge request's approvals as `GET .../approvals` answers. */
type ApprovalsJson = { approved_by?: ({ user?: UserJson } | null)[] } | null;

function named(user: UserJson): PullReviewer[] {
  return user?.username ? [{ name: user.username }] : [];
}

/**
 * The statuses GitLab documents for a hold that is not a person's review;
 * any status not named here, such as one GitLab is still working out or
 * one from a newer GitLab, says nothing about a review.
 */
const NOT_A_REVIEW = new Set([
  "mergeable",
  "conflict",
  "need_rebase",
  "draft_status",
  "ci_must_pass",
  "ci_still_running",
  "discussions_not_resolved",
  "blocked_status",
  "broken_status",
  "external_status_checks",
  "jira_association_missing",
  "locked_paths",
  "locked_lfs_files",
  "merge_request_blocked",
  "merge_time",
  "not_open",
  "policies_denied",
  "security_policy_pipeline_check",
  "security_policy_violations",
  "status_checks_must_pass",
  "title_regex",
  "commits_status",
]);

/**
 * A merge request's review fact from GitLab's own merge status
 * (`detailed_merge_status`): `requested_changes` is a reviewer asking for
 * changes, named by the reviewers list; `not_approved` waits on an approval,
 * from the reviewers not yet among those who approved. A documented hold
 * of another kind is no review; any other status is unknown. `read` reads a path of the merge
 * request; a list it cannot read names no one, and the state still stands.
 */
export async function gitlabReview(
  status: string | undefined,
  reviewers: readonly { username?: string }[] | undefined,
  read: (part: "reviewers" | "approvals") => Promise<unknown>,
): Promise<PullReview> {
  if (status === "requested_changes") {
    const listed = await listOf<ReviewerJson>(read, "reviewers");
    const changesBy = listed.flatMap((item) =>
      item?.state === "requested_changes" ? named(item.user) : [],
    );
    return { state: "changes-requested", ...(changesBy.length ? { changesBy } : {}) };
  }
  if (status !== "not_approved")
    return { state: status && NOT_A_REVIEW.has(status) ? "none" : "unknown" };
  let approved: Set<string> | undefined;
  try {
    const answer = (await read("approvals")) as ApprovalsJson;
    approved = new Set(
      (answer?.approved_by ?? []).flatMap((item) => named(item?.user)).map((user) => user.name),
    );
  } catch (caught) {
    if (isSignInForgeFailure(caught)) throw caught;
  }
  // Without the approvals, who still owes one is not known: name no one.
  const waitsOn = approved
    ? (reviewers ?? []).flatMap((user) =>
        named(user).filter((reviewer) => !approved.has(reviewer.name)),
      )
    : [];
  return { state: "required", ...(waitsOn.length ? { waitsOn } : {}) };
}

async function listOf<T>(
  read: (part: "reviewers" | "approvals") => Promise<unknown>,
  part: "reviewers",
): Promise<T[]> {
  try {
    const answer = await read(part);
    return Array.isArray(answer) ? (answer as T[]) : [];
  } catch (caught) {
    if (isSignInForgeFailure(caught)) throw caught;
    return [];
  }
}
