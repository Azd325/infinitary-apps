import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { cropPng } from "./pngCrop";

/**
 * An element's picture on Linux is cut from one frame of Chrome's picture
 * stream (INF-9921's approved plan, approach stop-flashes: pictures never
 * bring Chrome's minimized window onto the screen). The frame is a real one:
 * Google Chrome 158 for Linux streamed it for a 1280x800 page of four
 * coloured quarters, #e5484d, #30a46c, #0090ff and #ffc53d, with a black to
 * white strip across rows 390 to 409.
 */
const frame = readFileSync(
  join(__dirname, "../../../tests/fixtures/chrome-stream-frame/quadrants.png"),
);

/**
 * One pixel of a cut picture as hex. It reads the picture's own header and
 * rows; a cut picture's rows carry no filter, so its bytes are the pixels.
 */
function pixel(png: Buffer, x: number, y: number): string {
  const width = png.readUInt32BE(16);
  const channels = png[25] === 6 ? 4 : 3;
  const data: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") {
      data.push(png.subarray(at + 8, at + 8 + length));
    }
    at += 12 + length;
  }
  const rows = inflateSync(Buffer.concat(data));
  const stride = width * channels + 1;
  if (rows[y * stride] !== 0) throw new Error("a filtered row");
  const start = y * stride + 1 + x * channels;
  return rows.subarray(start, start + 3).toString("hex");
}

describe("cropPng", () => {
  it("cuts the box from a frame, its edges rounded outward to whole pixels", () => {
    const cut = cropPng(frame, { x: 619.5, y: 369.5, width: 40, height: 60 });
    expect({ width: cut.readUInt32BE(16), height: cut.readUInt32BE(20) }).toEqual({
      width: 41,
      height: 61,
    });
    expect(pixel(cut, 0, 0)).toBe("e5484d");
    expect(pixel(cut, 40, 0)).toBe("30a46c");
    expect(pixel(cut, 0, 60)).toBe("0090ff");
    expect(pixel(cut, 40, 60)).toBe("ffc53d");
    // Column 640 of the frame, half way along the strip.
    expect(pixel(cut, 21, 31)).toBe("7f7f7f");
  });

  it("keeps only the part of the box inside the frame", () => {
    const cut = cropPng(frame, { x: 1270, y: 790, width: 40, height: 40 });
    expect({ width: cut.readUInt32BE(16), height: cut.readUInt32BE(20) }).toEqual({
      width: 10,
      height: 10,
    });
    expect(pixel(cut, 9, 9)).toBe("ffc53d");
  });

  it("refuses a box wholly outside the frame, and a picture that is not a PNG", () => {
    expect(() => cropPng(frame, { x: 1280, y: 0, width: 10, height: 10 })).toThrow(
      "the box is outside the picture",
    );
    expect(() =>
      cropPng(Buffer.from("/9j/4AAQSkZJRgABAQ", "base64"), { x: 0, y: 0, width: 1, height: 1 }),
    ).toThrow("not a PNG");
  });
});
