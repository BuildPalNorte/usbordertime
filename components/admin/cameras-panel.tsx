"use client";

import {
  AdminDisclosure,
  AdminSearchInput,
  AdminSegmentedControl,
} from "@/components/admin/admin-controls";
import {
  AdminBadge,
  AdminEmpty,
  AdminSection,
  AdminStatStrip,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import {
  filterCameraItems,
  summarizeCameras,
  type CameraBorderFilter,
  type CameraDirectoryItem,
  type CameraKindFilter,
} from "@/lib/admin-pulse";
import { NO_DIRECT_FEED } from "@/lib/camera-feeds";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowTopRightOnSquareIcon } from "@heroicons-animated/react/arrow-top-right-on-square";
import { CheckIcon } from "@heroicons-animated/react/check";
import { ChevronRightIcon } from "@heroicons-animated/react/chevron-right";
import { ClipboardDocumentIcon } from "@heroicons-animated/react/clipboard-document";
import { VideoCameraIcon } from "@heroicons-animated/react/video-camera";
import { useMemo, useRef, useState } from "react";

const FEED_KIND_LABEL = { hls: "Live HLS", image: "Snapshot", embed: "Embed" } as const;

function cleanLabel(text: string): string {
  return text.replace(/[\u2013\u2014]/g, "-");
}

export function CamerasPanel({ items }: { items: CameraDirectoryItem[] }) {
  const [query, setQuery] = useState("");
  const [border, setBorder] = useState<CameraBorderFilter>("all");
  const [kind, setKind] = useState<CameraKindFilter>("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [unsupportedOpen, setUnsupportedOpen] = useState(false);
  const copyTimer = useRef(0);

  const stats = useMemo(() => summarizeCameras(items), [items]);
  const filtered = useMemo(
    () => filterCameraItems(items, query, border, kind),
    [items, query, border, kind],
  );

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        border: CameraDirectoryItem["border"];
        provider: string;
        pageUrl: string | null;
        feeds: CameraDirectoryItem[];
      }
    >();
    for (const item of filtered) {
      const existing = map.get(item.groupId);
      if (existing) {
        existing.feeds.push(item);
      } else {
        map.set(item.groupId, {
          id: item.groupId,
          name: cleanLabel(item.groupName),
          border: item.border,
          provider: item.provider,
          pageUrl: item.pageUrl,
          feeds: [item],
        });
      }
    }
    return [...map.values()];
  }, [filtered]);

  const copyUrl = async (id: string, src: string) => {
    haptic("selection");
    try {
      await navigator.clipboard.writeText(src);
      setCopiedId(id);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      haptic("error");
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <AdminStatStrip
        columns={4}
        items={[
          {
            label: "Total feeds",
            value: stats.total,
            detail: `Across ${stats.groups} crossing groups`,
          },
          {
            label: "Live HLS",
            value: stats.liveHls,
            detail: "Continuous video playlists",
            emphasis: "accent",
          },
          {
            label: "Snapshots & embeds",
            value: stats.snapshots + stats.embeds,
            detail: `${stats.snapshots} image snapshots, ${stats.embeds} embeds`,
          },
          {
            label: "Saved in DB",
            value: stats.saved,
            detail: `${stats.fallback} using built-in code addresses`,
          },
        ]}
      />

      {/* Search & Filter Toolbar */}
      <AdminSurface className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <AdminSearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search crossing, camera, provider, or URL"
            ariaLabel="Search cameras"
            className="lg:max-w-sm lg:flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <AdminSegmentedControl
              label="Filter cameras by border"
              size="sm"
              value={border}
              onChange={setBorder}
              options={[
                { id: "all", label: "All borders" },
                { id: "Mexico", label: "Mexico" },
                { id: "Canada", label: "Canada" },
              ]}
            />
            <AdminSegmentedControl
              label="Filter cameras by stream type"
              size="sm"
              value={kind}
              onChange={setKind}
              options={[
                { id: "all", label: "All types" },
                { id: "hls", label: "HLS" },
                { id: "image", label: "Snapshot" },
                { id: "embed", label: "Embed" },
                { id: "saved", label: "DB saved" },
              ]}
            />
          </div>
        </div>
      </AdminSurface>

      {/* Camera Groups */}
      <AdminSection
        title="Active camera directory"
        hint="Saved means the live address is cached in Postgres (auto-refreshed on 404). Built in means the code fallback is active."
        action={<AdminBadge>{filtered.length.toLocaleString("en-US")} shown</AdminBadge>}
      >
        {grouped.length === 0 ? (
          <AdminEmpty
            icon={<VideoCameraIcon size={20} className="flex items-center" aria-hidden />}
            title="No cameras match those filters"
            detail="Clear your search or switch back to all borders and stream types."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {grouped.map((group) => {
              const isOpen = !collapsed[group.id];
              const savedInGroup = group.feeds.filter((feed) => feed.source === "saved").length;

              return (
                <AdminSurface key={group.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        haptic("selection");
                        setCollapsed((current) => ({ ...current, [group.id]: isOpen }));
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <ChevronRightIcon
                        size={16}
                        aria-hidden
                        className={cn(
                          "flex shrink-0 items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
                          isOpen && "rotate-90 text-foreground",
                        )}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[15px] font-semibold text-foreground">{group.name}</p>
                          <AdminBadge>{group.border}</AdminBadge>
                          {savedInGroup > 0 && (
                            <AdminBadge tone="accent">{savedInGroup} DB saved</AdminBadge>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[12px] text-muted">
                          {group.provider} ({group.feeds.length}{" "}
                          {group.feeds.length === 1 ? "camera" : "cameras"})
                        </p>
                      </div>
                    </button>

                    {group.pageUrl && (
                      <a
                        href={group.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-muted transition-colors hover:text-foreground"
                      >
                        <span>Provider</span>
                        <ArrowTopRightOnSquareIcon size={14} className="flex items-center" aria-hidden />
                      </a>
                    )}
                  </div>

                  <AdminDisclosure open={isOpen}>
                    <ul className="divide-y divide-line border-t border-line">
                      {group.feeds.map((feed) => {
                        const copied = copiedId === feed.id;
                        return (
                          <li
                            key={feed.id}
                            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-[14px] font-medium text-foreground">
                                  {cleanLabel(feed.label)}
                                </p>
                                {feed.kind && (
                                  <AdminBadge tone={feed.kind === "hls" ? "accent" : "default"}>
                                    {FEED_KIND_LABEL[feed.kind]}
                                  </AdminBadge>
                                )}
                                <AdminBadge tone={feed.source === "saved" ? "accent" : "default"}>
                                  {feed.source === "saved" ? "Saved" : "Built in"}
                                </AdminBadge>
                              </div>
                              <p
                                className="mt-1 truncate font-mono text-[12px] text-muted"
                                title={feed.src}
                              >
                                {feed.src}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void copyUrl(feed.id, feed.src)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-surface-strong active:scale-[0.97]"
                              >
                                {copied ? (
                                  <>
                                    <CheckIcon size={14} className="flex items-center text-accent" aria-hidden />
                                    <span className="text-accent">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <ClipboardDocumentIcon size={14} className="flex items-center text-muted" aria-hidden />
                                    <span>Copy URL</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </AdminDisclosure>
                </AdminSurface>
              );
            })}
          </div>
        )}
      </AdminSection>

      {/* Reference: Known ports without direct public feeds */}
      <AdminSurface>
        <button
          type="button"
          aria-expanded={unsupportedOpen}
          onClick={() => {
            haptic("selection");
            setUnsupportedOpen((value) => !value);
          }}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-strong/35"
        >
          <div className="flex items-center gap-2.5">
            <ChevronRightIcon
              size={16}
              aria-hidden
              className={cn(
                "flex shrink-0 items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
                unsupportedOpen && "rotate-90 text-foreground",
              )}
            />
            <div>
              <p className="text-[14px] font-semibold text-foreground">
                Ports without direct public feeds ({NO_DIRECT_FEED.length})
              </p>
              <p className="text-[12px] text-muted">
                Reference notes on crossings blocked by logins, paywalls, or unavailable endpoints.
              </p>
            </div>
          </div>
        </button>

        <AdminDisclosure open={unsupportedOpen}>
          <ul className="divide-y divide-line border-t border-line bg-background/50">
            {NO_DIRECT_FEED.map((entry) => (
              <li
                key={entry.name}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-foreground">{cleanLabel(entry.name)}</p>
                  <p className="mt-0.5 text-[12px] text-muted">{cleanLabel(entry.why)}</p>
                </div>
                <a
                  href={entry.page}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 w-fit shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-muted transition-colors hover:text-foreground"
                >
                  <span>Source</span>
                  <ArrowTopRightOnSquareIcon size={14} className="flex items-center" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </AdminDisclosure>
      </AdminSurface>
    </div>
  );
}
