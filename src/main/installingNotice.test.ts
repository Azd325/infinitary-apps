import { installerHold } from "@core/update/windowsInstalling";
import * as m from "@shared/i18n/messages.generated";
import { expect, it } from "vitest";
import { installingBoxScript } from "./installingNotice";

// Words in any language reach PowerShell as they are: French and Cyrillic quotes end no string.
it("quotes the box's words for PowerShell and watches the installer's own file", () => {
  const hold = installerHold("C:\\Users\\O'Neil\\Programs\\infinitary\\Infinitary.exe");
  const script = installingBoxScript({
    hold,
    words: "L’application s’ouvrira d’elle-même.",
    close: m.shellDiagnosticsOk(),
    rightToLeft: true,
  });
  expect(script).toContain("$file = 'C:\\Users\\O''Neil\\Programs\\infinitary.installing'");
  expect(script).toContain("$label.Text = 'L’’application s’’ouvrira d’’elle-même.'");
  expect(script).toContain("$form.RightToLeft = 'Yes'");
});
