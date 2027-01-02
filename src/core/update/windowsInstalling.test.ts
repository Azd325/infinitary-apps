import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scratchDir } from "../../../tests/helpers/scratchDirs";
import { windowsHandOverScript } from "./windowsInstall";
import { handOverHold, heldOpen, INSTALLER_HOLD_SUFFIX, installerHold } from "./windowsInstalling";

/** Outside issue #3936: whether an update is being installed, read from the files its programs hold. */
describe("whether a Windows update is being installed", () => {
  it("reads a file another program holds as one, and no other answer", async () => {
    const file = join(scratchDir("inf-hold-"), "update.installing");
    expect(await heldOpen(file)).toBe(false);
    // A program that was stopped left its file with nobody holding it.
    writeFileSync(file, "");
    expect(await heldOpen(file)).toBe(false);
    const refused = (code: string) => async () => {
      throw Object.assign(new Error(code), { code });
    };
    expect(await heldOpen(file, refused("EBUSY"))).toBe(true);
    for (const code of ["ENOENT", "EPERM", "EACCES", "EMFILE"])
      expect(await heldOpen(file, refused(code)), code).toBe(false);
  });

  it("names the file the installer holds as the installer does", () => {
    expect(
      installerHold("C:\\Users\\kai\\AppData\\Local\\Programs\\infinitary\\Infinitary.exe"),
    ).toBe("C:\\Users\\kai\\AppData\\Local\\Programs\\infinitary.installing");
    const installer = readFileSync("packaging/build/installer.nsh", "utf8");
    expect(installer).toContain(`FileOpen $installingHold "$INSTDIR${INSTALLER_HOLD_SUFFIX}" w`);
  });

  it("lets the hand-over's file go before it opens a copy or looks for one opened", () => {
    const script = windowsHandOverScript({
      pid: 1,
      wanted: "C:\\data\\updates\\a.wanted",
      hold: handOverHold("C:\\data"),
      installer: "C:\\data\\updates\\setup.exe",
      executable: "C:\\app\\Infinitary.exe",
      resultFile: "C:\\data\\update-result.json",
      result: { from: "1", to: "2" },
      marker: { file: "C:\\data\\update-channel.json", earlier: null },
      page: "https://example.com",
    }).split("\n");
    const at = (start: string) => script.findIndex((line) => line.startsWith(start));
    // Held before it waits for the program it updates, so that one's end never goes unseen.
    expect(at("$hold = ")).toBeGreaterThan(-1);
    expect(at("$hold = ")).toBeLessThan(at("$old = "));
    expect(script[at("function Reopen {") + 1]).toBe("  LetHoldGo");
    expect(script[at("if ($code -eq 0)")]).toMatch(/^if \(\$code -eq 0\) \{ LetHoldGo; /);
  });
});
