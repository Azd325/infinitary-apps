import {
  type IntegrationsView,
  integrationsViewSchema,
  integrationViewSchema,
} from "@shared/integrations";
import { expect, it } from "vitest";
import { z } from "zod";
import { connectClient } from "../../../tests/helpers/connectionClient";
import { home } from "../../../tests/helpers/connectionHome";
import type { CoreDispatch } from "../dispatcher";

// Why a cloud account makes no sandbox (`cloud-account-unable`, INF-25993's
// goal: "Show the row on every screen that draws it"): a view from before reads
// each row strictly, so it is never answered or pushed `noSandboxes` and reads
// the account as one that is unavailable; a view naming the change reads why.
it("leaves why a cloud account makes no sandbox out for a view without the change", async () => {
  const listed: IntegrationsView = {
    integrations: [
      {
        id: "boat",
        kind: "cloud-sandboxes",
        name: "boat.dev",
        account: null,
        health: "unavailable",
        paused: false,
        actions: [],
        cloud: {
          provider: "boat",
          limitUsd: 10,
          leaseMinutes: 30,
          usedUsd: 0,
          tasks: [],
          allowed: [],
        },
        noSandboxes: { said: "Start the plan to create sandboxes." },
      },
    ],
    addable: [],
  };
  const at = await home({
    dispatch: (async (channel) => {
      if (channel === "inf:integrations:list") return listed;
      throw new Error("Unexpected request");
    }) as CoreDispatch,
  });
  const grant = await at.join();
  const older = await connectClient(grant, { changes: ["cloud-sandboxes"] });
  const current = await connectClient(grant, {
    changes: ["cloud-sandboxes", "cloud-account-unable"],
  });
  const olderView = integrationsViewSchema.extend({
    integrations: z.array(integrationViewSchema.omit({ noSandboxes: true }).strict()),
  });
  const asOlder = {
    ...listed,
    integrations: listed.integrations.map(({ noSandboxes: _why, ...row }) => row),
  };
  expect(olderView.parse(await older.invoke("inf:integrations:list", []))).toEqual(asOlder);
  expect(await current.invoke("inf:integrations:list", [])).toEqual(listed);
  at.events.emit("inf:integrations", listed);
  const pushed = await older.push((push) => push.channel === "inf:integrations");
  expect(olderView.parse(pushed.payload)).toEqual(asOlder);
  expect((await current.push((push) => push.channel === "inf:integrations")).payload).toEqual(
    listed,
  );
  await older.close();
  await current.close();
});
