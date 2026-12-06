import type { Core } from "@core/index";
import { clearPhoneCards } from "./phoneCrewCards";

/** INF-9611: seeds five real cards for the `cards-swipe` phone journey part. */
export async function seedSwipeDecideFixture(core: Core): Promise<Record<string, string>> {
  await clearPhoneCards(core);
  const directTitle = "Confirm the harbour notice";
  const menuTitle = "Approve the morning schedule";
  const redTitle = "Clean up the test buoy";
  const questionTitle = "Pick the beacon interval";
  const noteTitle = "The harbour forecast arrived";

  const cards = core.services.supervisor;
  cards.addFirstmateCard({
    id: "swipe-direct",
    title: directTitle,
    body: "<p>The morning notice is ready to post for the harbour crew.</p>",
    actions: [
      { id: "not-now", label: "Not now", declines: true },
      { id: "send-notice", label: "Send notice", default: true },
    ],
  });
  cards.addFirstmateCard({
    id: "swipe-menu",
    title: menuTitle,
    body: "<p>The morning schedule drops the weather line and folds finished tasks.</p>",
    actions: [
      { id: "abandon", label: "Abandon", declines: true },
      { id: "defer", label: "Save and defer" },
      { id: "approve", label: "Approve and build", default: true },
    ],
  });
  cards.addFirstmateCard({
    id: "swipe-red",
    title: redTitle,
    body: "<p>The test buoy finished its run and can be removed from the channel.</p>",
    actions: [
      { id: "discard", label: "Discard", declines: true, danger: true },
      { id: "keep-buoy", label: "Keep buoy", default: true },
    ],
  });
  cards.addFirstmateCard({
    id: "swipe-question",
    title: questionTitle,
    body: `<p>Choose how often the harbour beacon reports.</p>
      <fieldset data-inf-options-only><legend>Interval</legend>
      <label><input type="radio" required name="interval" value="short"> Every 15 minutes</label>
      <label><input type="radio" required name="interval" value="long"> Every hour</label></fieldset>`,
    actions: [{ id: "apply-interval", label: "Apply interval", default: true }],
  });
  cards.addFirstmateCard({
    id: "swipe-note",
    title: noteTitle,
    body: "<p>Light winds and clear visibility through noon.</p>",
    actions: [],
  });
  cards.cards.closeOut({ kind: "firstmate" }, "turn-end");
  cards.cards.flushBroadcast();

  return {
    direct: directTitle,
    menu: menuTitle,
    red: redTitle,
    question: questionTitle,
    note: noteTitle,
  };
}
