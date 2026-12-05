// The frame realm lib's pins, baked into the main bundle by
// scripts/frame-lib.ts (src/main/frames/frameLibFiles.ts reads them).
declare module "virtual:fm-frame-lib" {
  export const FRAME_LIB_PINS: Readonly<Record<string, string>>;
}

// The browser-side Wrapped picture drawer and font rules, baked into the main
// bundle by scripts/wrapped-picture-bundle.ts (src/main/wrappedPicture.ts).
declare module "virtual:inf-wrapped-picture-script" {
  export const WRAPPED_PICTURE_SCRIPT: string;
  export const WRAPPED_FONT_CSS: string;
}
