import { setCurrentLanguage } from "@shared/i18n/current";
import type { UsageWrapped, UsageWrappedPicture } from "@shared/usageWrapped";
import { presentNumbers, shownNumbers, type WrappedChoices } from "@shared/wrappedPicture";
import { drawWrapped, PICTURE_HEIGHT, PICTURE_WIDTH } from "./wrappedDraw";
import { applyWrappedScriptFonts, loadWrappedFaces, wrappedFontStacks } from "./wrappedFonts";
import { wrappedFigure, wrappedFileName } from "./wrappedWords";

/**
 * Browser-side entry for drawing a 1080 x 1350 Wrapped PNG inside a hidden
 * Electron window (`src/main/wrappedPicture.ts`), using the exact same
 * `drawWrapped`, `wrappedWords` and script font stacks the Usage tab runs.
 */

export async function drawWrappedPicture(input: {
  read: UsageWrapped;
  choices: WrappedChoices;
  language: string;
  computerLanguages?: readonly string[];
}): Promise<UsageWrappedPicture> {
  setCurrentLanguage(input.language);
  applyWrappedScriptFonts(input.language, input.computerLanguages);
  await loadWrappedFaces();
  const canvas = document.createElement("canvas");
  canvas.width = PICTURE_WIDTH;
  canvas.height = PICTURE_HEIGHT;
  const present = presentNumbers(input.read);
  const figures = shownNumbers(input.choices.look, input.choices.order, present).flatMap(
    (number) => wrappedFigure(number, input.read) ?? [],
  );
  drawWrapped(canvas, {
    look: input.choices.look,
    colors: input.choices.colors,
    read: input.read,
    figures,
    name: input.choices.name.trim(),
    fonts: wrappedFontStacks(),
    lang: input.language,
  });
  const url = canvas.toDataURL("image/png");
  const prefix = "data:image/png;base64,";
  if (!url.startsWith(prefix)) throw new Error("The picture did not draw");
  const baseName = wrappedFileName(input.read);
  const name = baseName.toLowerCase().endsWith(".png") ? baseName : `${baseName}.png`;
  return { name, data: url.slice(prefix.length) };
}
