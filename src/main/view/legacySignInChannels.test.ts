import { describe, expect, it } from "vitest";
import { signInRequestForHome } from "./legacySignInChannels";

/**
 * Part 6 of INF-8661 (sign-in-channels): a newer paired view talking to an
 * older home without `computer-sign-in-channels` translates unified sign-in,
 * forge and custom API calls targeting a computer back to the `inf:devices:*`
 * aliases or asks to update the home.
 */
describe("signInRequestForHome", () => {
  it("passes requests unchanged when the home lists computer-sign-in-channels", () => {
    const changes = ["computer-sign-in-channels"];
    expect(signInRequestForHome("inf:accounts:custom:profiles", ["mini"], changes)).toEqual({
      channel: "inf:accounts:custom:profiles",
      args: ["mini"],
    });
    expect(
      signInRequestForHome(
        "inf:accounts:add",
        ["github-copilot", "oauth", { deviceId: "mini", enterpriseHost: "acme.ghe.com" }],
        changes,
      ),
    ).toEqual({
      channel: "inf:accounts:add",
      args: ["github-copilot", "oauth", { deviceId: "mini", enterpriseHost: "acme.ghe.com" }],
    });
  });

  it("rewrites unified calls to inf:devices:* aliases for an older home", () => {
    expect(signInRequestForHome("inf:accounts:custom:profiles", ["mini"], [])).toEqual({
      channel: "inf:devices:custom:profiles",
      args: ["mini"],
    });
    expect(
      signInRequestForHome(
        "inf:accounts:custom:review",
        ["https://a.example", "public", null, "mini"],
        [],
      ),
    ).toEqual({
      channel: "inf:devices:custom:review",
      args: ["mini", "https://a.example", "public"],
    });
    expect(
      signInRequestForHome("inf:accounts:add", ["openai-codex", "oauth", { deviceId: "mini" }], []),
    ).toEqual({
      channel: "inf:devices:sign-in",
      args: ["mini", "openai-codex", "oauth"],
    });
    expect(signInRequestForHome("inf:auth:prompt-reply", ["p1", "code", "si1"], [])).toEqual({
      channel: "inf:devices:sign-in:answer",
      args: ["si1", "p1", "code"],
    });
    expect(signInRequestForHome("inf:auth:cancel", ["si1"], [])).toEqual({
      channel: "inf:devices:sign-in:cancel",
      args: ["si1"],
    });
    expect(signInRequestForHome("inf:forges:sign-in", ["github.com", "mini"], [])).toEqual({
      channel: "inf:devices:forge-sign-in",
      args: ["mini", "github.com"],
    });
  });

  it("refuses calls an older home cannot answer in words", () => {
    expect(() =>
      signInRequestForHome(
        "inf:accounts:add",
        ["github-copilot", "oauth", { deviceId: "mini", enterpriseHost: "acme.ghe.com" }],
        [],
      ),
    ).toThrow("Update Infinitary");
    expect(() =>
      signInRequestForHome("inf:accounts:sign-in", ["acct-1", { deviceId: "mini" }], []),
    ).toThrow("Update Infinitary");
    expect(() => signInRequestForHome("inf:forges:cancel", ["mini"], [])).toThrow(
      "Update Infinitary",
    );
  });
});
