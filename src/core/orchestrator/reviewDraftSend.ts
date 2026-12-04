import { formatList } from "@shared/i18n/format";
import * as m from "@shared/i18n/messages.generated";
import { englishOf, said } from "@shared/i18n/said";
import { reviewerHandle } from "@shared/pullReview";
import {
  type Forge,
  type ForgeChange,
  isSignInForgeFailure,
  isTransientForgeFailure,
} from "../forge";
import type { ChangeChecks } from "./changeChecks";
import type { ChangeContext } from "./changeContext";
import type { MergeAttempt } from "./changeMerge";
import type { MergeGuard } from "./mergeOutcome";

/**
 * Mark the crew's review draft ready for review on the captain's approved
 * merge (docs/forge.md, "A project whose merges need a review"): only the
 * task's own draft at the approved version, at most once under one
 * approval, so a draft a person returned to after the click stays one
 * until a new click. Activity names who the host asked. "sent" and
 * undefined let the merge go on: its checks and the review the host
 * requires hold it as for any pull request, and a sign-in the host lets
 * skip the review merges.
 */
export async function sendForReview(
  context: ChangeContext,
  checks: ChangeChecks,
  taskId: string,
  forge: Forge,
  change: ForgeChange,
  guard: MergeGuard,
): Promise<MergeAttempt | "sent" | undefined> {
  const kept = context.options.tasks.get(taskId)?.delivery?.reviewDraft;
  if (!kept || change.number === undefined || kept.number !== change.number) return undefined;
  if (!forge.markReady || !forge.pull || !guard.approval) return undefined;
  const label = forge.label(change);
  const pull = await forge.pull(change.number);
  checks.observeReview(taskId, pull);
  if (pull.readiness !== "draft") return undefined;
  if (kept.sent?.approval === guard.approval)
    return {
      ok: false,
      // i18n-exempt: served to the crewmate in the merge answer, stays English
      text: `Cannot merge yet: ${label} is a draft again after the captain's click sent it for review. Someone returned it to a draft where the project lives, and the app does not mark it ready again under the same approval; a new merge click does.`,
      plain: m.settleChangeDraftAgain(),
      stop: "draft",
    };
  const held = guard.held?.() ?? guard.beforeDispatch(change.headSha, true);
  // i18n-exempt: served to the crewmate in the merge answer, stays English
  if (held) return { ok: false, text: `Cannot merge yet: ${held}.`, stop: "guidance" };
  try {
    await forge.markReady(change, () => undefined);
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : String(caught);
    return {
      ok: false,
      // i18n-exempt: served to the crewmate in the merge answer, stays English
      text: `Cannot send ${label} for review: ${message}`,
      problem: message,
      ...(isTransientForgeFailure(caught) ? { transient: true } : {}),
      ...(isSignInForgeFailure(caught)
        ? { signIn: context.signInFact(forge, context.options.tasks.get(taskId)?.repoId) }
        : {}),
    };
  }
  // Who the host asked, read back once it is ready: GitHub requests its
  // code owners then. A read that fails keeps who the draft said it would ask.
  const after = await forge.pull(change.number).catch(() => undefined);
  if (after) checks.observeReview(taskId, after);
  const asked = after?.review?.waitsOn ?? pull.review?.asks;
  context.options.tasks.delivery.recordChangeEvidence(taskId, {
    reviewDraft: {
      number: kept.number,
      draft: after?.readiness === "draft",
      sent: {
        head: change.headSha,
        at: context.now(),
        approval: guard.approval,
        ...(asked ? { asked } : {}),
      },
    },
  });
  const place = forge.place ?? "";
  const fact = !asked
    ? said("mergeSentForReviewUnnamed", { change: label, place })
    : asked.length === 0
      ? said("mergeSentForReviewNoOne", { change: label, place })
      : said("mergeSentForReview", {
          change: label,
          place,
          who: formatList([...new Set(asked.map(reviewerHandle))]),
        });
  context.options.tasks.note(taskId, englishOf(fact), {
    news: true,
    feed: true,
    actor: "host",
    data: { feedLine: true, said: fact },
  });
  return "sent";
}
