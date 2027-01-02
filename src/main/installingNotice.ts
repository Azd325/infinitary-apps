import type { spawn } from "node:child_process";
import { powerShellWord } from "@core/devices/powerShellWord";
import { installerHold } from "@core/update/windowsInstalling";
import { currentDirection } from "@shared/i18n/current";
import * as m from "@shared/i18n/messages.generated";
import { languageOverride, startLanguage } from "@shared/i18n/start";
import { startOutlivingScript } from "./outlivingScript";
import { commandWords } from "./workCommand";

/**
 * A start while a Windows installer writes this copy (./start.ts;
 * docs/alpha.md, "While an update installs"): it says an update is being
 * installed on its error output, for a terminal, a log and a Task Scheduler
 * run, and in a box for a person who opened the app. The box is a Windows
 * PowerShell window of its own, never this program's: a window here would
 * hold the files the installer writes and draw with ones not written yet.
 */
export async function sayInstalling(spawnImpl?: typeof spawn): Promise<number> {
  const { app } = await import("electron");
  await startLanguage(
    app.getPreferredSystemLanguages(),
    languageOverride(process.env, app.isPackaged),
  );
  const words = m.commandNoticeInstalling();
  await new Promise((done) => process.stderr.write(`${words}\n`, done));
  // A command has its words above; only a start that would open the window has a person to tell.
  if (commandWords(process.argv, Boolean(process.defaultApp)) === null)
    await startOutlivingScript(
      installingBoxScript({
        hold: installerHold(process.execPath),
        words,
        close: m.shellDiagnosticsOk(),
        rightToLeft: currentDirection() === "rtl",
      }),
      spawnImpl,
    );
  return 1;
}

/**
 * The box: in front of what the person uses, one at a time however often
 * they click, and gone by itself once the installer lets its file go, which
 * is when the app opens. It is plain PowerShell, compiling nothing, as the
 * hand-over is (`windowsHandOverScript`).
 */
export function installingBoxScript(values: {
  /** The file the installer holds (`installerHold`). */
  hold: string;
  words: string;
  close: string;
  rightToLeft: boolean;
}): string {
  // i18n-exempt: a PowerShell script Windows runs, its words handed in
  return [
    "$ErrorActionPreference = 'Stop'",
    "$only = New-Object System.Threading.Mutex($false, 'Local\\InfinitaryInstalling')",
    "try { if (-not $only.WaitOne(0)) { exit } } catch [System.Threading.AbandonedMutexException] {}",
    `$file = ${powerShellWord(values.hold)}`,
    // 32 is Windows' sharing violation: the installer still holds the file.
    "function Held {",
    "  try { [IO.File]::Open($file, 'Open', 'ReadWrite', 'ReadWrite').Dispose(); $false }",
    "  catch { $e = $_.Exception; while ($e.InnerException) { $e = $e.InnerException }; ($e.HResult -band 65535) -eq 32 }",
    "}",
    "Add-Type -AssemblyName System.Windows.Forms, System.Drawing",
    "$form = New-Object System.Windows.Forms.Form",
    "$form.Text = 'Infinitary'",
    "$form.FormBorderStyle = 'FixedDialog'; $form.MaximizeBox = $false; $form.MinimizeBox = $false",
    "$form.StartPosition = 'CenterScreen'; $form.TopMost = $true",
    "$form.AutoSize = $true; $form.AutoSizeMode = 'GrowAndShrink'",
    "$form.Font = [System.Drawing.SystemFonts]::MessageBoxFont",
    ...(values.rightToLeft ? ["$form.RightToLeft = 'Yes'; $form.RightToLeftLayout = $true"] : []),
    "$rows = New-Object System.Windows.Forms.FlowLayoutPanel",
    "$rows.FlowDirection = 'TopDown'; $rows.AutoSize = $true; $rows.Padding = New-Object System.Windows.Forms.Padding(16)",
    "$label = New-Object System.Windows.Forms.Label",
    `$label.AutoSize = $true; $label.MaximumSize = New-Object System.Drawing.Size(380, 0); $label.Text = ${powerShellWord(values.words)}`,
    "$label.Margin = New-Object System.Windows.Forms.Padding(0, 0, 0, 16)",
    "$button = New-Object System.Windows.Forms.Button",
    `$button.AutoSize = $true; $button.Anchor = 'Right'; $button.Text = ${powerShellWord(values.close)}`,
    "$button.Add_Click({ $form.Close() })",
    "$rows.Controls.Add($label); $rows.Controls.Add($button); $form.Controls.Add($rows)",
    "$form.AcceptButton = $button; $form.CancelButton = $button",
    "$timer = New-Object System.Windows.Forms.Timer",
    "$timer.Interval = 500",
    "$timer.Add_Tick({ if (-not (Held)) { $timer.Stop(); $form.Close() } })",
    "$form.Add_Shown({ $form.Activate(); $timer.Start() })",
    "[void]$form.ShowDialog()",
  ].join("\n");
}
