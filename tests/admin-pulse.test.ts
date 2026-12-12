import { describe, expect, it } from "vitest";
import {
  campaignConversionRate,
  filterCameraItems,
  funnelWithStepRates,
  summarizeCameras,
  summarizeLiveBorder,
  type CameraDirectoryItem,
} from "@/lib/admin-pulse";
import type { PortWaitTime } from "@/lib/border-wait-times";
import type { AdminChatBridge, AdminCrossing } from "@/lib/admin-usage";

const EMPTY_LANE = { operationalStatus: "N/A", delayMinutes: null, lanesOpen: null, updateTime: null };

function port(
  portNumber: string,
  portName: string,
  crossingName: string | null,
  delayMinutes: number | null,
  border = "Mexican Border",
  portStatus = "Open",
): PortWaitTime {
  return {
    portNumber,
    border,
    portName,
    crossingName,
    hours: "24 hrs",
    date: "10/12/2026",
    time: "10:00",
    portStatus,
    constructionNotice: null,
    commercial: { maximumLanes: null, standard: EMPTY_LANE, fast: EMPTY_LANE },
    passenger: {
      maximumLanes: 6,
      standard: {
        operationalStatus: delayMinutes === null ? "Update Pending" : "",
        delayMinutes,
        lanesOpen: delayMinutes === null ? null : 3,
        updateTime: "At 10:00 am",
      },
      nexusSentri: EMPTY_LANE,
      ready: EMPTY_LANE,
    },
    pedestrian: { maximumLanes: null, standard: EMPTY_LANE, ready: EMPTY_LANE },
  };
}

describe("summarizeLiveBorder", () => {
  const ports: PortWaitTime[] = [
    port("230101", "BROWNSVILLE", "GATEWAY", 10),
    port("230102", "BROWNSVILLE", "B&M", 30),
    port("250401", "SAN YSIDRO", null, 75),
    port("380001", "DETROIT", "AMBASSADOR BRIDGE", null, "Canadian Border", "Closed"),
    port("260401", "NOGALES", "DECONCINI", null),
  ];

  const crossings: AdminCrossing[] = [
    {
      portNumber: "250401",
      label: "San Ysidro",
      saved: 42,
      alerts: 7,
      alarms: 3,
      people: 50,
      viewers: 30,
      opens: 120,
      guestViewers: 10,
      guestOpens: 15,
      waitMinutes: 75,
    },
  ];

  const chat: AdminChatBridge[] = [
    {
      portNumber: "250401",
      label: "San Ysidro",
      total: 4,
      riders: 3,
      lastAt: "2026-10-12T10:00:00.000Z",
      messages: [],
    },
  ];

  it("categorizes port wait tones and ranks busiest crossings with rider demand", () => {
    const summary = summarizeLiveBorder(ports, crossings, chat);
    expect(summary.totalPorts).toBe(5);
    expect(summary.clear).toBe(1);
    expect(summary.busy).toBe(1);
    expect(summary.slow).toBe(1);
    expect(summary.closed).toBe(1);
    expect(summary.unknown).toBe(1);
    expect(summary.busiest.map((row) => row.portNumber)).toEqual(["250401", "230102", "230101"]);
    expect(summary.busiest[0]).toMatchObject({
      waitMinutes: 75,
      tone: "slow",
      saved: 42,
      watching: 10,
      chatMessages: 4,
      lanesOpen: 3,
      maxLanes: 6,
    });
  });
});

describe("summarizeCameras & filterCameraItems", () => {
  const items: CameraDirectoryItem[] = [
    {
      id: "brownsville:nuevo",
      label: "Nuevo",
      groupId: "brownsville",
      groupName: "Brownsville",
      border: "Mexico",
      provider: "Comtodo",
      pageUrl: "https://comtodo.com/",
      kind: "hls",
      src: "https://stream.example/nuevo.m3u8",
      source: "saved",
    },
    {
      id: "laredo-1-US",
      label: "Bridge I, U.S. side",
      groupId: "laredo",
      groupName: "Laredo",
      border: "Mexico",
      provider: "City of Laredo",
      pageUrl: "https://portlaredo.com/",
      kind: "image",
      src: "https://openlaredo.example/bridge1.jpg",
      source: "fallback",
    },
    {
      id: "ambassador-1",
      label: "Traffic into the U.S.",
      groupId: "ambassador",
      groupName: "Ambassador Bridge",
      border: "Canada",
      provider: "DIBC",
      pageUrl: "https://ambassadorbridge.com/",
      kind: "image",
      src: "https://ambassador.example/cam.jpg",
      source: "fallback",
    },
  ];

  it("summarizes totals across kinds and storage sources", () => {
    expect(summarizeCameras(items)).toEqual({
      total: 3,
      liveHls: 1,
      snapshots: 2,
      embeds: 0,
      saved: 1,
      fallback: 2,
      groups: 3,
    });
  });

  it("filters by query, border, stream kind, and DB-saved status", () => {
    expect(filterCameraItems(items, "", "Canada", "all").map((item) => item.id)).toEqual(["ambassador-1"]);
    expect(filterCameraItems(items, "", "all", "saved").map((item) => item.id)).toEqual(["brownsville:nuevo"]);
    expect(filterCameraItems(items, "laredo", "Mexico", "image").map((item) => item.id)).toEqual(["laredo-1-US"]);
    expect(filterCameraItems(items, "m3u8", "all", "hls").map((item) => item.id)).toEqual(["brownsville:nuevo"]);
  });
});

describe("campaignConversionRate & funnelWithStepRates", () => {
  it("computes bounded conversion rates and null when unopened", () => {
    expect(campaignConversionRate(5, 0)).toBeNull();
    expect(campaignConversionRate(10, 40)).toBeCloseTo(0.25);
    expect(campaignConversionRate(50, 10)).toBe(1);
  });

  it("computes step-over-step funnel retention rates", () => {
    const rows = funnelWithStepRates([
      { key: "joined", label: "Signed in", count: 100, share: 1 },
      { key: "saved", label: "Saved", count: 60, share: 0.6 },
      { key: "watching", label: "Watching", count: 30, share: 0.3 },
    ]);
    expect(rows[0].fromPrevious).toBeNull();
    expect(rows[1].fromPrevious).toBeCloseTo(0.6);
    expect(rows[2].fromPrevious).toBeCloseTo(0.5);
  });
});
