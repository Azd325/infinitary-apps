import { setCurrentLanguage } from "@shared/i18n/current";
import type { UsageWrapped, UsageWrappedPicture } from "@shared/usageWrapped";
import { presentNumbers, shownNumbers, type WrappedChoices } from "@shared/wrappedPicture";
import { drawWrapped, PICTURE_HEIGHT, PICTURE_WIDTH } from "./wrappedDraw";
import { wrappedFigure, wrappedFileName } from "./wrappedWords";

/**
 * Browser-side entry for drawing a 1080 x 1350 Wrapped PNG inside a hidden
 * Electron window (`src/main/wrappedPicture.ts`), using the exact same
 * `drawWrapped` and `wrappedWords` the Usage tab runs.
 */

// i18n-exempt: font names, not words
const FACES = [
  '500 40px "Space Grotesk"',
  '600 40px "Space Grotesk"',
  '700 40px "Space Grotesk"',
  '500 40px "JetBrains Mono"',
  '700 40px "JetBrains Mono"',
];

export async function drawWrappedPicture(input: {
  read: UsageWrapped;
  choices: WrappedChoices;
  language: string;
}): Promise<UsageWrappedPicture> {
  setCurrentLanguage(input.language);
  await Promise.all(FACES.map((face) => document.fonts.load(face))).catch(() => undefined);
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
    // i18n-exempt: font names, not words
    fonts: {
      ui: '"Space Grotesk", system-ui, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, monospace',
    },
    lang: input.language,
  });
  const url = canvas.toDataURL("image/png");
  const prefix = "data:image/png;base64,";
  if (!url.startsWith(prefix)) throw new Error("The picture did not draw");
  return { name: wrappedFileName(input.read), data: url.slice(prefix.length) };
}
