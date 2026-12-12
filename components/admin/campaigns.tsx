"use client";

import {
  AdminBadge,
  AdminEmpty,
  AdminMeterBar,
  AdminSection,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { campaignConversionRate } from "@/lib/admin-pulse";
import { formatAgo } from "@/lib/admin-time";
import { campaignPath, slugFromName, type Campaign } from "@/lib/campaign";
import { haptic } from "@/lib/haptics";
import { CheckIcon } from "@heroicons-animated/react/check";
import { ClipboardDocumentIcon } from "@heroicons-animated/react/clipboard-document";
import { LinkIcon } from "@heroicons-animated/react/link";
import { useRef, useState } from "react";

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

/**
 * Name a campaign, preview & copy `/?c=<slug>`, and track unique browser opens,
 * new account sign-ups, and conversion rate.
 */
export function Campaigns({ initial, now }: { initial: Campaign[]; now?: number }) {
  const [campaigns, setCampaigns] = useState(initial);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef(0);

  const previewSlug = slugFromName(name);
  const peakOpened = Math.max(1, ...campaigns.map((row) => Math.max(row.opened, row.users)));

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) {
      if (!trimmed) {
        haptic("error");
        setMessage("Give the campaign a name.");
      }
      return;
    }
    haptic("selection");
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await response.json().catch(() => null)) as { campaign?: Campaign; error?: string } | null;
      if (!response.ok || !data?.campaign) {
        haptic("error");
        setMessage(data?.error ?? "Could not create that campaign.");
        return;
      }
      haptic("success");
      setCampaigns((current) => [data.campaign!, ...current.filter((row) => row.slug !== data.campaign!.slug)]);
      setName("");
    } catch {
      haptic("error");
      setMessage("Could not create that campaign.");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async (slug: string) => {
    haptic("selection");
    const link = `${window.location.origin}${campaignPath(slug)}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      haptic("error");
      setMessage("Could not copy that link.");
      return;
    }
    setCopied(slug);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
  };

  return (
    <AdminSection
      title="Campaign links"
      hint="Create a tracking link before sharing. Opens are unique browsers that landed on it; accounts are new profiles created from it."
      action={campaigns.length > 0 ? <AdminBadge>{plural(campaigns.length, "campaign", "campaigns")}</AdminBadge> : undefined}
    >
      <div className="flex flex-col gap-4">
        <AdminSurface className="p-4 sm:p-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void create();
            }}
          >
            <label htmlFor="campaign-name" className="block text-[12px] font-medium text-muted">
              Campaign name
            </label>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
              <input
                id="campaign-name"
                value={name}
                maxLength={60}
                placeholder="Instagram October"
                onChange={(event) => {
                  setName(event.target.value);
                  if (message) setMessage(null);
                }}
                className="h-11 min-w-0 flex-1 appearance-none rounded-2xl border border-line bg-background px-4 text-[15px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
              />
              <button
                type="submit"
                disabled={busy || name.trim().length === 0}
                aria-busy={busy}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-accent px-5 text-[14px] font-semibold whitespace-nowrap text-accent-ink transition-transform duration-100 ease-out active:scale-[0.98] disabled:opacity-50"
              >
                {busy ? "Creating..." : "Create link"}
              </button>
            </div>

            {previewSlug && (
              <p className="mt-2 text-[12px] text-muted">
                Link preview:{" "}
                <span className="font-mono text-foreground">{campaignPath(previewSlug)}</span>
              </p>
            )}

            {message && (
              <p role="alert" className="mt-2.5 text-[13px] leading-snug text-danger">
                {message}
              </p>
            )}
          </form>
        </AdminSurface>

        {campaigns.length === 0 ? (
          <AdminEmpty
            icon={<LinkIcon size={20} className="flex items-center" aria-hidden />}
            title="No campaigns yet"
            detail="Create your first campaign link above to attribute visits and sign-ups."
          />
        ) : (
          <AdminSurface>
            <ul className="divide-y divide-line">
              {campaigns.map((campaign) => {
                const conversion = campaignConversionRate(campaign.users, campaign.opened);
                const isCopied = copied === campaign.slug;

                return (
                  <li key={campaign.slug} className="px-4 py-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[15px] font-medium text-foreground">{campaign.name}</p>
                          {conversion !== null && (
                            <AdminBadge tone={conversion >= 0.25 ? "accent" : "default"}>
                              {Math.round(conversion * 100)}% sign-in
                            </AdminBadge>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[12px] text-muted">
                          {campaignPath(campaign.slug)}
                          {now && campaign.createdAt ? ` | ${formatAgo(campaign.createdAt, now)}` : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right tabular-nums">
                          <p className="text-[15px] font-semibold text-foreground">
                            {plural(campaign.users, "account", "accounts")}
                          </p>
                          <p className="text-[12px] text-muted">
                            {campaign.opened.toLocaleString("en-US")} opened
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void copyLink(campaign.slug)}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-background px-3 text-[12px] font-medium whitespace-nowrap text-foreground transition-colors hover:bg-surface-strong active:scale-[0.97]"
                        >
                          {isCopied ? (
                            <>
                              <CheckIcon size={14} className="flex items-center text-accent" aria-hidden />
                              <span className="text-accent">Copied</span>
                            </>
                          ) : (
                            <>
                              <ClipboardDocumentIcon size={14} className="flex items-center text-muted" aria-hidden />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <AdminMeterBar
                      share={Math.max(campaign.opened, campaign.users) / peakOpened}
                      tone={campaign.users > 0 ? "accent" : "foreground"}
                      className="mt-2.5"
                    />
                  </li>
                );
              })}
            </ul>
          </AdminSurface>
        )}
      </div>
    </AdminSection>
  );
}
