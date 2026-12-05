// The person's own ambient styles and own color themes as one list, kept by
// the first mate's computer and shown by every window (docs/themes.md, "Your
// own themes"; docs/ambient-music.md, "Your own styles"). Each computer's own
// look keeps only which one it plays and wears, by id.

import { z } from "zod";
import { isOwnStyleId, ownStyleId, ownStylesSchema, type SavedOwnStyle } from "./ambientOwn";
import { ownColorThemesSchema, type SavedOwnTheme, savedOwnThemeSchema } from "./ownColorThemes";
import { type Appearance, DEFAULT_AMBIENT_STYLE } from "./preferences";

export const ownListSchema = z.strictObject({
  styles: ownStylesSchema,
  themes: ownColorThemesSchema,
});
export type OwnList = z.infer<typeof ownListSchema>;

export const NO_OWN_LIST: OwnList = { styles: [], themes: [] };

/** A whole replacement of either half, as the first mate's own-style and own-theme lines save it. */
export const ownListChangeSchema = z.strictObject({
  styles: ownStylesSchema.optional(),
  themes: ownColorThemesSchema.optional(),
});
export type OwnListChange = z.infer<typeof ownListChangeSchema>;

export const ownListRemovalSchema = z.strictObject({
  kind: z.enum(["style", "theme"]),
  id: z.string().min(1).max(64),
});
export type OwnListRemoval = z.infer<typeof ownListRemovalSchema>;

/** Each joined id that took a new name, by the id it had on the joining computer. */
const renamesSchema = z.record(z.string(), z.string());
export const ownListJoinedSchema = z.strictObject({
  list: ownListSchema,
  renamed: z.strictObject({ styles: renamesSchema, themes: renamesSchema }),
});
export type OwnListJoined = z.infer<typeof ownListJoinedSchema>;

type Saved = { id: string; name: string };

/** Key order never counts: a style read back from the store and one sent over the connection compare equal. */
function sameContent(a: object, b: object): boolean {
  const canonical = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(canonical)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .filter(([key]) => key !== "id")
              .sort(([x], [y]) => (x < y ? -1 : 1))
              .map(([key, inner]) => [key, canonical(inner)]),
          )
        : value;
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

/** The longest name both halves' schemas take, so a new name always saves. */
const LONGEST_NAME = Math.min(
  ownStylesSchema.element.shape.name.maxLength ?? Number.POSITIVE_INFINITY,
  savedOwnThemeSchema.shape.name.maxLength ?? Number.POSITIVE_INFINITY,
);

/**
 * A name for an item whose name another item already holds: its name and the
 * lowest number from 2 that gives a free id, the name shortened where an id
 * would cut the number off (an id keeps 30 characters of its name). The id is
 * the new name's own, so asking the first mate again under it changes that item.
 */
function freeName(name: string, taken: ReadonlySet<string>): { name: string; id: string } {
  // Shortened to one character, each number gives its own id, so one of these
  // count-plus-one numbers is always free.
  for (let n = 2; n <= taken.size + 2; n += 1) {
    const suffix = ` ${n}`;
    for (let keep = Math.min(name.length, LONGEST_NAME - suffix.length); keep >= 1; keep -= 1) {
      const candidate = `${name.slice(0, keep).trimEnd()}${suffix}`;
      const id = ownStyleId(candidate);
      if (!taken.has(id)) return { name: candidate, id };
    }
  }
  throw new Error(`No free name for ${name}.`);
}

function joinHalf<T extends Saved>(
  kept: readonly T[],
  joining: readonly T[],
): { items: T[]; renamed: Record<string, string> } {
  const items = [...kept];
  const renamed: Record<string, string> = {};
  for (const item of joining) {
    const holder = items.find((one) => one.id === item.id);
    if (!holder) {
      items.push(item);
      continue;
    }
    if (sameContent(holder, item)) continue;
    const free = freeName(item.name, new Set(items.map((one) => one.id)));
    items.push({ ...item, ...free });
    renamed[item.id] = free.id;
  }
  return { items, renamed };
}

/**
 * A computer's own list joining the one kept here, once, on its first connect
 * after the update: each item kept here stays as it is; each joining item is
 * kept once, under its own name where that name is free or holds the same
 * item, else under a new name; nothing is dropped.
 */
export function joinOwnList(kept: OwnList, joining: OwnList): OwnListJoined {
  const styles = joinHalf<SavedOwnStyle>(kept.styles, joining.styles);
  const themes = joinHalf<SavedOwnTheme>(kept.themes, joining.themes);
  return {
    list: { styles: styles.items, themes: themes.items },
    renamed: { styles: styles.renamed, themes: themes.renamed },
  };
}

/** The list without one item; removing one already gone changes nothing. */
export function removeFromOwnList(list: OwnList, removal: OwnListRemoval): OwnList {
  return removal.kind === "style"
    ? { ...list, styles: list.styles.filter((own) => own.id !== removal.id) }
    : { ...list, themes: list.themes.filter((own) => own.id !== removal.id) };
}

/**
 * A computer's look once the list no longer holds the own style it played or
 * the own theme it wore: it plays the default and wears that theme's base,
 * which the look already names. Anything else it picks stays, a newer
 * build's shipped style among them.
 */
export function withoutGonePicks(look: Appearance, list: OwnList): Appearance {
  const gone = (pick: string | undefined, half: readonly Saved[]) =>
    // An own theme's id is an own style's kind of id (`ownThemeId`).
    pick !== undefined && isOwnStyleId(pick) && !half.some((own) => own.id === pick);
  const { colorTheme, ...rest } = look;
  return {
    ...rest,
    ...(colorTheme === undefined || gone(colorTheme, list.themes) ? {} : { colorTheme }),
    ...(gone(look.ambientStyle, list.styles) ? { ambientStyle: DEFAULT_AMBIENT_STYLE } : {}),
  };
}

/** A computer's pick after its list joined: one renamed is picked by its new id. */
export function renamedPick(
  pick: string | undefined,
  renamed: Record<string, string>,
): string | undefined {
  return pick === undefined ? undefined : (renamed[pick] ?? pick);
}
