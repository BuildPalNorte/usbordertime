"use client";

import { AnnouncementComposer } from "@/components/admin/announcement-composer";
import { AdminStatStrip } from "@/components/admin/admin-primitives";
import { useAdminNav } from "@/components/admin/admin-shell";
import { useMemo } from "react";

export function BroadcastsPanel({ deviceCount }: { deviceCount: number }) {
  const { announcements, setAnnouncements } = useAdminNav();

  const active = useMemo(
    () => announcements.find((entry) => entry.status === "sent" && entry.active) ?? null,
    [announcements],
  );
  const scheduled = useMemo(
    () => announcements.filter((entry) => entry.status === "scheduled").length,
    [announcements],
  );
  const sentTotal = useMemo(
    () => announcements.filter((entry) => entry.status === "sent").length,
    [announcements],
  );

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <AdminStatStrip
        columns={3}
        items={[
          {
            label: "Reachable devices",
            value: deviceCount,
            detail: "Web Push subscriptions ready right now",
            emphasis: "accent",
          },
          {
            label: "In-app notice",
            value: active ? (active.surface === "banner" ? "Live banner" : "Live modal") : "None",
            detail: active ? active.title : "Toggle any sent broadcast below to show it",
          },
          {
            label: "History & queue",
            value: sentTotal,
            detail: scheduled > 0 ? `${scheduled} scheduled to send later` : "No scheduled broadcasts queued",
          },
        ]}
      />

      <AnnouncementComposer
        history={announcements}
        setHistory={setAnnouncements}
        deviceCount={deviceCount}
      />
    </div>
  );
}
