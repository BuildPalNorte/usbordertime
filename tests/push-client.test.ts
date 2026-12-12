import { afterEach, describe, expect, it, vi } from "vitest";
import { pushSupport, subscribePushSupport } from "@/lib/push-client";

type Listener = () => void;

function createEventHub() {
  const map = new Map<string, Set<Listener>>();
  return {
    addEventListener(type: string, listener: Listener) {
      let set = map.get(type);
      if (!set) {
        set = new Set();
        map.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type: string, listener: Listener) {
      map.get(type)?.delete(listener);
    },
    dispatch(type: string) {
      map.get(type)?.forEach((listener) => listener());
    },
    count(type: string) {
      return map.get(type)?.size ?? 0;
    },
  };
}

function setupBrowser(permission: NotificationPermission) {
  const windowEvents = createEventHub();
  const documentEvents = createEventHub();
  const mediaEvents = createEventHub();
  const permissionEvents = createEventHub();

  const notification = { permission };
  const doc = {
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: documentEvents.addEventListener,
    removeEventListener: documentEvents.removeEventListener,
  };
  const win = {
    PushManager: class {},
    Notification: notification,
    addEventListener: windowEvents.addEventListener,
    removeEventListener: windowEvents.removeEventListener,
    matchMedia: () => ({
      matches: false,
      addEventListener: mediaEvents.addEventListener,
      removeEventListener: mediaEvents.removeEventListener,
    }),
  };
  const nav = {
    userAgent: "Mozilla/5.0",
    platform: "MacIntel",
    maxTouchPoints: 0,
    serviceWorker: {},
    permissions: {
      query: vi.fn(async () => ({
        addEventListener: permissionEvents.addEventListener,
        removeEventListener: permissionEvents.removeEventListener,
      })),
    },
  };

  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", nav);
  vi.stubGlobal("Notification", notification);

  return { notification, doc, windowEvents, documentEvents, mediaEvents, permissionEvents };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("subscribePushSupport", () => {
  it("notifies listeners when permission changes via Permissions API, focus, or visibility", async () => {
    const env = setupBrowser("granted");
    expect(pushSupport()).toBe("granted");

    const seen: string[] = [];
    const unsubscribe = subscribePushSupport(() => {
      seen.push(pushSupport());
    });

    // Let navigator.permissions.query resolve and attach its change listener.
    await Promise.resolve();
    expect(env.permissionEvents.count("change")).toBe(1);

    // Disabling notifications fires Permissions API change immediately.
    env.notification.permission = "denied";
    env.permissionEvents.dispatch("change");
    expect(seen).toEqual(["denied"]);

    // Returning to the tab re-checks permission via visibilitychange.
    env.notification.permission = "default";
    env.doc.visibilityState = "hidden";
    env.documentEvents.dispatch("visibilitychange");
    expect(seen).toEqual(["denied"]);

    env.doc.visibilityState = "visible";
    env.documentEvents.dispatch("visibilitychange");
    expect(seen).toEqual(["denied", "ask"]);

    // Window focus re-checks permission as well.
    env.notification.permission = "granted";
    env.windowEvents.dispatch("focus");
    expect(seen).toEqual(["denied", "ask", "granted"]);

    // Unsubscribing cleans up every browser listener.
    unsubscribe();
    expect(env.windowEvents.count("focus")).toBe(0);
    expect(env.documentEvents.count("visibilitychange")).toBe(0);
    expect(env.mediaEvents.count("change")).toBe(0);
    expect(env.permissionEvents.count("change")).toBe(0);
  });
});
