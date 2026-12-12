import { describe, expect, it } from "vitest";
import {
  crossingMetricValue,
  filterAndSortCrossings,
  filterChatBridges,
  splitCrossingLabel,
  summarizeUsage,
  type AdminChatBridge,
  type AdminCrossing,
  type AdminUsageTotals,
} from "@/lib/admin-usage";

const CROSSINGS: AdminCrossing[] = [
  {
    portNumber: "230101",
    label: "Nuevo · Brownsville",
    saved: 40,
    alerts: 6,
    alarms: 3,
    people: 48,
    viewers: 30,
    opens: 120,
    guestViewers: 12,
    guestOpens: 25,
    waitMinutes: 15,
  },
  {
    portNumber: "230102",
    label: "Viejo · Brownsville",
    saved: 25,
    alerts: 10,
    alarms: 5,
    people: 30,
    viewers: 20,
    opens: 180,
    guestViewers: 20,
    guestOpens: 40,
    waitMinutes: 50,
  },
  {
    portNumber: "230501",
    label: "Hidalgo · Pharr",
    saved: 55,
    alerts: 2,
    alarms: 1,
    people: 55,
    viewers: 10,
    opens: 20,
    guestViewers: 0,
    guestOpens: 0,
    waitMinutes: null,
  },
];

const CHAT: AdminChatBridge[] = [
  {
    portNumber: "230101",
    label: "Nuevo · Brownsville",
    total: 3,
    riders: 2,
    lastAt: "2026-10-12T17:00:00.000Z",
    messages: [
      {
        id: "m1",
        portNumber: "230101",
        name: "Ana",
        email: "ana@example.com",
        message: "Line moving fast",
        hasPhoto: true,
        at: "2026-10-12T17:00:00.000Z",
        hidden: false,
        reactions: 2,
        reports: 0,
        replyTo: null,
      },
      {
        id: "m2",
        portNumber: "230101",
        name: "Luis",
        email: "luis@example.com",
        message: "Bad comment",
        hasPhoto: false,
        at: "2026-10-12T16:30:00.000Z",
        hidden: true,
        reactions: 0,
        reports: 3,
        replyTo: null,
      },
      {
        id: "m3",
        portNumber: "230101",
        name: "Ana",
        email: "ana@example.com",
        message: "Thanks",
        hasPhoto: false,
        at: "2026-10-12T16:00:00.000Z",
        hidden: false,
        reactions: 0,
        reports: 0,
        replyTo: "Luis: Bad",
      },
    ],
  },
];

const USAGE: AdminUsageTotals = {
  active: 42,
  byKind: {
    visit: 100,
    ask: 15,
    alert: 18,
    alarm: 9,
    sync: 60,
    open: 310,
    chat: 12,
    flagged: 1,
  },
};

describe("filterAndSortCrossings", () => {
  it("sorts by people, opens, saved, watching, and live wait with nulls last", () => {
    expect(filterAndSortCrossings(CROSSINGS, "", "people").map((c) => c.portNumber)).toEqual([
      "230101",
      "230501",
      "230102",
    ]);
    expect(filterAndSortCrossings(CROSSINGS, "", "opens").map((c) => c.portNumber)).toEqual([
      "230102",
      "230101",
      "230501",
    ]);
    expect(filterAndSortCrossings(CROSSINGS, "", "saved").map((c) => c.portNumber)).toEqual([
      "230501",
      "230101",
      "230102",
    ]);
    expect(filterAndSortCrossings(CROSSINGS, "", "watching").map((c) => c.portNumber)).toEqual([
      "230102",
      "230101",
      "230501",
    ]);
    expect(filterAndSortCrossings(CROSSINGS, "", "wait").map((c) => c.portNumber)).toEqual([
      "230102",
      "230101",
      "230501",
    ]);
    expect(crossingMetricValue(CROSSINGS[2], "wait")).toBeNull();
  });

  it("filters by label or port number case-insensitively", () => {
    expect(filterAndSortCrossings(CROSSINGS, "  viejo ", "people").map((c) => c.portNumber)).toEqual(["230102"]);
    expect(filterAndSortCrossings(CROSSINGS, "230501", "people").map((c) => c.portNumber)).toEqual(["230501"]);
  });
});

describe("splitCrossingLabel", () => {
  it("splits title and subtitle around the middle-dot separator", () => {
    expect(splitCrossingLabel("Nuevo · Brownsville")).toEqual({ title: "Nuevo", subtitle: "Brownsville" });
    expect(splitCrossingLabel("Bridge of the Americas")).toEqual({
      title: "Bridge of the Americas",
      subtitle: null,
    });
  });
});

describe("filterChatBridges", () => {
  it("filters down to photo or flagged messages and recomputes bridge totals", () => {
    const photos = filterChatBridges(CHAT, "photos");
    expect(photos).toHaveLength(1);
    expect(photos[0].total).toBe(1);
    expect(photos[0].riders).toBe(1);
    expect(photos[0].messages[0].id).toBe("m1");

    const flagged = filterChatBridges(CHAT, "flagged");
    expect(flagged).toHaveLength(1);
    expect(flagged[0].total).toBe(1);
    expect(flagged[0].messages[0].id).toBe("m2");
  });
});

describe("summarizeUsage", () => {
  it("aggregates total actions, account/guest opens, and chat counters", () => {
    expect(summarizeUsage({ crossings: CROSSINGS, chat: CHAT, usage: USAGE })).toEqual({
      totalActions: 525,
      totalOpens: 385,
      accountOpens: 320,
      guestOpens: 65,
      chatMessages: 3,
      chatRiders: 2,
      chatPhotos: 1,
      chatFlagged: 1,
    });
  });
});
