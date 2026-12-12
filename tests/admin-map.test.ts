import { describe, expect, it } from "vitest";
import {
  boundsForPoints,
  bubbleRadius,
  formatMetricValue,
  metricValue,
  nearbyOriginCount,
  originAreaSummary,
  rankedBridges,
  spreadOverlappingBridges,
  type AdminMapBridge,
  type AdminMapOrigin,
} from "@/lib/admin-map";

function bridge(portNumber: string, extra: Partial<AdminMapBridge> = {}): AdminMapBridge {
  return {
    portNumber,
    label: `Bridge ${portNumber}`,
    title: `Bridge ${portNumber}`,
    city: "Brownsville",
    region: "Mexican border",
    location: { lat: 25.9, lng: -97.5 },
    people: 0,
    guestViewers: 0,
    totalPeople: 0,
    opens: 0,
    guestOpens: 0,
    totalOpens: 0,
    saved: 0,
    alerts: 0,
    alarms: 0,
    watching: 0,
    chatMessages: 0,
    chatRiders: 0,
    lastChatAt: null,
    waitMinutes: null,
    waitTone: "unknown",
    ...extra,
  };
}

function origin(id: string, extra: Partial<AdminMapOrigin> = {}): AdminMapOrigin {
  return {
    id,
    name: id,
    email: `${id}@example.com`,
    location: { lat: 25.9, lng: -97.5 },
    joinedAt: "2026-10-10T12:00:00.000Z",
    lastActive: "2026-10-12T12:00:00.000Z",
    sourceLabel: "Friend",
    campaignName: null,
    saved: 1,
    opens: 3,
    alerts: 0,
    alarms: 0,
    days: 2,
    questions: 0,
    depth: 3,
    topBridges: [],
    nearestCity: "Brownsville",
    nearestMiles: 2,
    ...extra,
  };
}

describe("rankedBridges & metricValue", () => {
  const bridges = [
    bridge("a", { totalPeople: 12, totalOpens: 40, chatMessages: 3, saved: 8, watching: 2, waitMinutes: 25, waitTone: "busy" }),
    bridge("b", { totalPeople: 5, totalOpens: 10, chatMessages: 19, saved: 2, watching: 7, waitMinutes: 0, waitTone: "clear" }),
    bridge("c", { totalPeople: 0, totalOpens: 0, chatMessages: 0, saved: 0, watching: 0, waitMinutes: 60, waitTone: "slow" }),
  ];

  it("ranks bridges by most used, opens, chat, saved, and watching while omitting zeros", () => {
    expect(rankedBridges(bridges, "used").map((row) => row.portNumber)).toEqual(["a", "b"]);
    expect(rankedBridges(bridges, "opens").map((row) => row.portNumber)).toEqual(["a", "b"]);
    expect(rankedBridges(bridges, "chat").map((row) => row.portNumber)).toEqual(["b", "a"]);
    expect(rankedBridges(bridges, "saved").map((row) => row.portNumber)).toEqual(["a", "b"]);
    expect(rankedBridges(bridges, "watching").map((row) => row.portNumber)).toEqual(["b", "a"]);
  });

  it("includes 0-minute wait readings under Live wait and sorts longest wait first", () => {
    expect(rankedBridges(bridges, "wait").map((row) => row.portNumber)).toEqual(["c", "a", "b"]);
    expect(metricValue(bridges[1], "wait")).toBe(0);
    expect(formatMetricValue(1, "chat")).toBe("1 message");
    expect(formatMetricValue(19, "chat")).toBe("19 messages");
    expect(formatMetricValue(0, "wait")).toBe("0 min");
  });
});

describe("spreadOverlappingBridges", () => {
  it("keeps distinct bridges untouched and separates bridges sharing an exact point", () => {
    const items = [
      bridge("1", { location: { lat: 26.1, lng: -98.2 } }),
      bridge("2", { location: { lat: 26.1, lng: -98.2 } }),
      bridge("3", { location: { lat: 27.5, lng: -99.5 } }),
    ];
    const spread = spreadOverlappingBridges(items);
    expect(spread[2].location).toEqual({ lat: 27.5, lng: -99.5 });
    expect(spread[0].location).not.toEqual(spread[1].location);
  });
});

describe("originAreaSummary & spatial helpers", () => {
  it("groups near-border origins by city and far origins as inland", () => {
    const rows = [
      origin("u1", { location: { lat: 25.9, lng: -97.5 }, nearestCity: "Brownsville", nearestMiles: 3 }),
      origin("u2", { location: { lat: 25.88, lng: -97.48 }, nearestCity: "Brownsville", nearestMiles: 5 }),
      origin("u3", { location: { lat: 29.76, lng: -95.36 }, nearestCity: "Brownsville", nearestMiles: 300 }),
    ];
    const areas = originAreaSummary(rows);
    expect(areas.map((a) => [a.label, a.count, a.kind])).toEqual([
      ["Brownsville area", 2, "border"],
      ["Farther from border", 1, "inland"],
    ]);
    expect(nearbyOriginCount(bridge("1", { location: { lat: 25.9, lng: -97.5 } }), rows, 35)).toBe(2);
    expect(boundsForPoints(rows.map((r) => r.location))).not.toBeNull();
    expect(boundsForPoints([])).toBeNull();
  });

  it("scales bubble radius monotonically within bounds", () => {
    expect(bubbleRadius(0, 100, 10, 26)).toBe(10);
    expect(bubbleRadius(100, 100, 10, 26)).toBe(26);
    expect(bubbleRadius(25, 100, 10, 26)).toBe(18);
  });
});
