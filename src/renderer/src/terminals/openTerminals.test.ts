import { type PersonTerminal, TERMINAL_OWN_ID } from "@shared/personTerminals";
import type { RequiredActionStatus } from "@shared/requiredActions";
import { describe, expect, it } from "vitest";
import { openTerminalWords } from "./openTerminals";

/** INF-25134: an update names the terminals it ends before the captain's click. */
describe("the terminals an update ends", () => {
  const on = (title: string, computer?: string) => ({
    title,
    requiredAction: {
      ...(computer ? { run: { id: `run-${title}`, computer } } : {}),
    } as RequiredActionStatus,
  });
  const rows = [
    on("Rebuild the system", "this-mac"),
    on("Sign in to the registry", "box"),
    on("Turn on the relay"),
    { title: "Fix the footer" },
  ];

  it("names each step whose command still runs, on the computer that updates", () => {
    const every = openTerminalWords(rows, []);
    for (const title of ["Rebuild the system", "Sign in to the registry"])
      expect(every).toContain(title);
    for (const title of ["Turn on the relay", "Fix the footer"]) expect(every).not.toContain(title);
    const box = openTerminalWords(rows, [], "box");
    expect(box).toContain("Sign in to the registry");
    expect(box).not.toContain("Rebuild the system");
  });

  it("says nothing where none is open", () => {
    expect(openTerminalWords(rows, [], "laptop")).toBeNull();
    expect(openTerminalWords(rows.slice(2), [])).toBeNull();
  });

  it("names the person's own by where each started, a window's own only for that window's update", () => {
    const own = (computer: string, name: string, project?: string): PersonTerminal => ({
      run: `${computer}-${name}`,
      computer,
      name,
      folder: "/srv/site",
      home: project === undefined,
      shell: "zsh",
      startedAt: 1,
      ...(project ? { project } : {}),
    });
    const open = [own("box", "Linux box", "Site"), own(TERMINAL_OWN_ID, "Laptop")];
    expect(openTerminalWords([], open)).toContain("Site on Linux box");
    expect(openTerminalWords([], open)).not.toContain("Laptop");
    expect(openTerminalWords([], open, TERMINAL_OWN_ID)).toContain("home folder on Laptop");
  });
});
