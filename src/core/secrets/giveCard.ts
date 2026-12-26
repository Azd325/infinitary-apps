import {
  SECRET_GIVE_ASKS_SHOWN,
  SECRET_GIVE_NO_ALLOW_HIDDEN,
  SECRET_GIVE_WORDS,
} from "@shared/secretGive";
import { secretName } from "@shared/secretNames";
import {
  SECRET_APPROVAL_CARD_WORDS,
  SECRET_ASK_CARD_WORDS,
  SECRET_CHECKED_WORDS,
  type SecretsView,
} from "@shared/secrets";
import { escapeCardText } from "../orchestrator/cardText";
import {
  type CardAllowsWhere,
  SECRET_REQUEST_STYLE,
  type SecretIdentities,
  secretCheckedLine,
} from "./approvalCard";
import type { GiveFacts } from "./brokers";

type Use = SecretsView["uses"][number];

/** What an approving device reads of a give, as plain rows; the first mate's card draws the same facts. */
export function giveCheckedFacts(give: GiveFacts): { name: string; value: string }[] {
  const words = SECRET_GIVE_WORDS;
  return [
    {
      name: words.connection,
      value: give.adds ? `${give.connection} (${words.added})` : give.connection,
    },
    { name: SECRET_APPROVAL_CARD_WORDS.runs, value: give.program },
    { name: words.arrivesAs, value: give.variable },
    ...(give.replaces ? [{ name: words.replaces, value: words.replacesValue(give.variable) }] : []),
    { name: words.used, value: words.usedValue },
    ...words.staysLines(give.keeps).map((value) => ({ name: words.stays, value })),
  ];
}

/**
 * The card one press hands a kept secret to a connection on (docs/secrets.md,
 * "Handing a kept secret to a connection"): every fact its Allow covers in the
 * open, since the press lasts for every start.
 */
export function secretGiveBody(
  use: Use,
  give: GiveFacts,
  asked: { task: string | null },
  identities: SecretIdentities,
  notice: string | undefined,
  confirms: CardAllowsWhere,
  approvers: readonly string[],
  noPassword: boolean,
): string {
  const text = escapeCardText;
  const words = SECRET_GIVE_WORDS;
  const card = SECRET_APPROVAL_CARD_WORDS;
  const row = (name: string, value: string, quiet = false) =>
    `<div><dt>${text(name)}</dt><dd${quiet ? ' class="secret-request-quiet"' : ""}>${value}</dd></div>`;
  const list = (lines: readonly string[]) =>
    `<ul>${lines.map((line) => `<li>${text(line)}</li>`).join("")}</ul>`;
  const stays = words.staysLines(give.keeps);
  const secrets = use.secrets
    .map(
      (secret) =>
        `<li data-secret-ref="${text(secret.ref)}"><b data-secret-name>${text(secretName(identities, secret.ref))}</b></li>`,
    )
    .join("");
  const checked = use.secrets
    .map((secret) => row(SECRET_CHECKED_WORDS.secret, secretCheckedLine(identities, secret)))
    .join("");
  // i18n-exempt: only markup; its words come from the catalog
  return `${SECRET_REQUEST_STYLE}
  <div class="secret-request">
    ${notice ? `<p role="status">${text(notice)}</p>` : ""}
    <dl aria-label="${text(card.listRequest)}">
      ${row(card.secret, `<ul aria-label="${text(card.listSecrets)}">${secrets}</ul>`)}
      ${row(words.connection, `<b>${text(give.connection)}</b>${give.adds ? ` <span class="secret-request-as">${text(words.added)}</span>` : ""}`)}
      ${row(card.runs, `<code class="secret-request-cmd">${text(give.program)}</code>`)}
      ${row(words.arrivesAs, `<code>${text(give.variable)}</code>`)}
      ${give.replaces ? row(words.replaces, text(words.replacesValue(give.variable))) : ""}
      ${row(words.used, `<b>${text(words.usedValue)}</b>`)}
      ${stays.length ? row(words.stays, list(stays)) : ""}
      ${row(card.reason(asked.task), `“${text(use.reason)}”${asked.task ? "" : `<small>${text(SECRET_ASK_CARD_WORDS.asked(null))}</small>`}`, true)}
    </dl>
    <details><summary>${text(card.checked)}</summary>
      <dl class="secret-request-deep" aria-label="${text(card.listChecked)}">${checked}</dl>
    </details>
    ${
      confirms === "nowhere"
        ? `<p class="secret-request-none">${text(card.cannotConfirm(noPassword))}</p>`
        : `<p class="inf-muted">${text(`${words.keep} ${card.keep(false)}`)} ${
            confirms === "here"
              ? `${SECRET_GIVE_ASKS_SHOWN}${text(words.asksHere)}</span>`
              : text(card.confirmElsewhere(approvers))
          } ${SECRET_GIVE_NO_ALLOW_HIDDEN}${text(words.noAllow(confirms === "here"))}</span></p>`
    }
  </div>`;
}
