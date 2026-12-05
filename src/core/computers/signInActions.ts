import type { CoreInvokeChannel, InvokeRequest, InvokeResponse } from "@shared/ipc";
import type { CoreServices } from "../coreServices";
import type { AuthInteractionBridge } from "../pi/piAuth";

type SignInActionChannel = Extract<
  CoreInvokeChannel,
  | "inf:accounts:custom:profiles"
  | "inf:accounts:custom:review"
  | "inf:accounts:custom:address"
  | "inf:accounts:custom:connect"
  | "inf:accounts:custom:check"
  | "inf:accounts:custom:discover"
  | "inf:accounts:custom:cancel"
  | "inf:accounts:custom:save"
  | "inf:accounts:custom:recheck"
  | "inf:accounts:add"
  | "inf:accounts:sign-in"
  | "inf:accounts:use-saved-reset"
  | "inf:accounts:use-saved-resets"
  | "inf:forges:sign-in"
  | "inf:forges:sign-in-browser"
  | "inf:forges:sign-in-key"
  | "inf:forges:sign-in-cli"
  | "inf:forges:cancel"
  | "inf:forges:sign-out"
>;

export type SignInActionHandlers = {
  [C in SignInActionChannel]: (
    ...args: InvokeRequest<C>
  ) => Promise<InvokeResponse<C>> | InvokeResponse<C>;
};

export type SignInActionHelpers = {
  stoppable: <T>(run: (bridge: AuthInteractionBridge) => Promise<T>) => Promise<T>;
  reapplyCustomFile: () => void;
  emitModelsChanged: () => void;
};

/**
 * Unified sign-in, forge, and custom API handlers for both the home and every
 * computer that runs work (`computer-sign-in-channels.md`). Each channel takes
 * an optional computer id; absent, it runs on the home's own stores.
 */
export function signInActionHandlers(
  services: CoreServices,
  helpers: SignInActionHelpers,
): SignInActionHandlers {
  return {
    "inf:accounts:custom:profiles": (deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-profiles", [])
        : services.vault.customProfiles(),
    "inf:accounts:custom:review": (baseUrl, mode, pem, deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-review", [
            baseUrl,
            mode,
            pem ?? undefined,
          ])
        : services.vault.customReview(baseUrl, mode, pem ?? undefined),
    "inf:accounts:custom:address": (baseUrl, deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-address", [baseUrl])
        : services.vault.customAddress(baseUrl),
    "inf:accounts:custom:connect": (input, deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-connect", [input])
        : services.vault.customConnect(input),
    "inf:accounts:custom:check": (draftId, modelId, deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-check", [draftId, modelId])
        : services.vault.customCheck(draftId, modelId),
    "inf:accounts:custom:discover": (draftId, deviceId) =>
      deviceId
        ? services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-discover", [draftId])
        : services.vault.customDiscover(draftId),
    "inf:accounts:custom:cancel": (draftId, deviceId) => {
      if (deviceId)
        return services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-cancel", [draftId]);
      services.vault.customCancel(draftId);
      return { ok: true as const };
    },
    "inf:accounts:custom:save": async (draftId, paused, deviceId) => {
      if (deviceId)
        return services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-save", [
          draftId,
          paused,
        ]);
      const replacement = services.vault.customReplacement(draftId);
      if (
        replacement &&
        (services.supervisor.sessions.accountHasActiveTurns(replacement) ||
          ((services.firstmate.boundAccount() ?? services.settings.getFirstmateAccount()) ===
            replacement &&
            services.firstmate.isBusy()))
      )
        throw new Error(
          "Matching work is still running. Apply this checked replacement once it is idle.",
        );
      const record = await services.vault.customSave(draftId, paused);
      // A connection approved from the file starts following it at once.
      helpers.reapplyCustomFile();
      services.slots.reconcile();
      services.firstRun.reconcile();
      const view = services.vault.customViews().find((entry) => entry.accountId === record.id);
      if (!view) throw new Error("This connection could not be saved.");
      helpers.emitModelsChanged();
      return view;
    },
    "inf:accounts:custom:recheck": async (accountId, deviceId) => {
      if (deviceId)
        return services.deviceSignIns.custom(deviceId, "inf:sign-ins:custom-recheck", [accountId]);
      const view = await services.vault.customRecheck(accountId);
      services.slots.reconcile();
      services.firstRun.reconcile();
      helpers.emitModelsChanged();
      return view;
    },

    "inf:accounts:add": async (providerId, type, options) => {
      if (options?.deviceId)
        return services.deviceSignIns.start(
          options.deviceId,
          providerId,
          type,
          undefined,
          options.enterpriseHost,
        );
      const record = await helpers.stoppable((bridge) =>
        services.vault.add(
          providerId,
          type,
          bridge,
          options?.enterpriseHost ? { enterpriseHost: options.enterpriseHost } : {},
        ),
      );
      const views = await services.vault.views();
      const added = views.find((view) => view.id === record.id);
      if (!added) throw new Error("The account was not registered.");
      services.slots.reconcile();
      // Its own catalog, in the background: nothing waits on it.
      void services.servedModels.refresh(record.id);
      // The gate may just have closed: the first time, that is the welcome.
      services.firstRun.reconcile();
      // An account whose models are known without a catalog read, such as
      // Antigravity's shipped list, changes the pickers now; no read will say so.
      helpers.emitModelsChanged();
      return added;
    },

    "inf:accounts:sign-in": async (accountId, options) => {
      if (options?.deviceId)
        return services.deviceSignIns.signInAccount(options.deviceId, accountId);
      await helpers
        .stoppable((bridge) => services.vault.signIn(accountId, bridge, options?.another === true))
        .finally(() => services.claudeSignInEnded(accountId));
      void services.servedModels.refresh(accountId);
      const view = (await services.vault.views()).find((entry) => entry.id === accountId);
      if (!view) throw new Error("The account is no longer registered.");
      services.firstRun.reconcile();
      return view;
    },

    "inf:accounts:use-saved-reset": (accountId, options) => {
      const where = options?.deviceId ? { deviceId: options.deviceId } : {};
      return options?.signIn
        ? helpers.stoppable((bridge) => services.redeemSavedReset(accountId, { ...where, bridge }))
        : services.redeemSavedReset(accountId, where);
    },

    "inf:accounts:use-saved-resets": async (accountId, on, options) => {
      const where = options?.deviceId ? { deviceId: options.deviceId } : {};
      if (on && options?.signIn)
        await helpers.stoppable((bridge) =>
          services.setUseSavedResets(accountId, on, { ...where, bridge }),
        );
      else await services.setUseSavedResets(accountId, on, where);
      return { ok: true as const };
    },

    "inf:forges:sign-in": (host, deviceId) =>
      deviceId ? services.deviceSignIns.startForge(deviceId, host) : services.forges.signIn(host),
    "inf:forges:sign-in-browser": (input, deviceId) =>
      deviceId
        ? services.deviceSignIns.forgeBrowser(deviceId, input)
        : services.forges.signInWithBrowser(input),
    "inf:forges:sign-in-key": (input, deviceId) =>
      deviceId
        ? services.deviceSignIns.forgeWithKey(deviceId, input)
        : services.forges.signInWithKey(input),
    "inf:forges:sign-in-cli": (address, deviceId) =>
      deviceId
        ? services.deviceSignIns.forgeWithCli(deviceId, address)
        : services.forges.signInWithCli(address),
    "inf:forges:cancel": async (deviceId) => {
      if (deviceId) await services.deviceSignIns.cancelForge(deviceId);
      else services.forges.cancel();
      return services.forges.view();
    },
    "inf:forges:sign-out": async (host, deviceId) => {
      if (deviceId) await services.deviceSignIns.signOutForge(deviceId, host);
      else services.forges.signOut(host);
      return services.forges.view();
    },
  };
}
