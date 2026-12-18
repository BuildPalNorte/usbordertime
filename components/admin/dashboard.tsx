import { AccountList } from "@/components/admin/account-list";
import { AdminShell } from "@/components/admin/admin-shell";
import { BroadcastsPanel } from "@/components/admin/broadcasts-panel";
import { BusinessesPanel } from "@/components/admin/businesses-panel";
import { CamerasPanel } from "@/components/admin/cameras-panel";
import { GrowthPanel } from "@/components/admin/growth-panel";
import { PulsePanel } from "@/components/admin/pulse-panel";
import { UsageMap } from "@/components/admin/usage-map";
import { UsagePanel } from "@/components/admin/usage-panel";
import { summarizeUsage } from "@/lib/admin-usage";
import type { AdminData, AdminViewer } from "@/lib/admin.server";
import type { ReactNode } from "react";

export function AdminDashboard({
  viewer,
  data,
  children,
}: {
  viewer: AdminViewer;
  data: AdminData;
  children?: ReactNode;
}) {
  const { insights } = data;
  const now = Date.parse(insights.generatedAt);

  const usageSummary = summarizeUsage({
    crossings: data.crossings,
    chat: data.chat,
    usage: data.usage,
  });

  const campaignNames = Object.fromEntries(
    data.campaigns.map((campaign) => [campaign.slug, campaign.name]),
  );

  const emailToAccountId = Object.fromEntries(
    insights.accounts.map((account) => [account.email.toLowerCase(), account.id]),
  );

  const growthBefore = Math.max(
    0,
    insights.accounts.length - insights.growth.reduce((sum, entry) => sum + entry.count, 0),
  );

  const waitlistedBusinesses = data.businesses.filter((biz) => biz.status === "waitlisted").length;

  return (
    <AdminShell
      viewer={viewer}
      feed={data.feed}
      now={now}
      problem={data.problem}
      accountTotal={data.accountTotal}
      cameraCount={data.cameraDirectory.length}
      flaggedChatCount={usageSummary.chatFlagged}
      waitlistedBusinesses={waitlistedBusinesses}
      initialAnnouncements={data.announcements}
      panels={{
        pulse: (
          <PulsePanel
            accountTotal={data.accountTotal}
            recentActive={insights.recent}
            idleAccounts={insights.idle}
            arrivals={data.arrivals}
            deviceCount={data.deviceCount}
            alertSummary={data.alertSummary}
            scheduleSummary={data.scheduleSummary}
            feed={data.feed}
            liveBorder={data.liveBorder}
            opens={data.opens}
            funnel={insights.funnel}
            chatMessages={usageSummary.chatMessages}
            chatBridges={data.chat.length}
            flaggedChatCount={usageSummary.chatFlagged}
            now={now}
          />
        ),
        crossings: (
          <UsagePanel
            cities={data.cities}
            chat={data.chat}
            crossings={data.crossings}
            usage={data.usage}
            exchange={data.exchange}
            often={insights.often}
            portLabels={data.portLabels}
            emailToAccountId={emailToAccountId}
            now={now}
          />
        ),
        map: <UsageMap data={data.map} now={now} />,
        cameras: <CamerasPanel items={data.cameraDirectory} />,
        riders: (
          <AccountList
            accounts={insights.accounts}
            accountTotal={data.accountTotal}
            now={now}
            portLabels={data.portLabels}
            campaignNames={campaignNames}
          />
        ),
        growth: (
          <GrowthPanel
            arrivals={data.arrivals}
            growth={insights.growth}
            before={growthBefore}
            guestsBefore={insights.guestsBefore}
            sources={insights.sources}
            inviters={insights.inviters}
            campaigns={data.campaigns}
            now={now}
          />
        ),
        businesses: <BusinessesPanel initialBusinesses={data.businesses} now={now} />,
        broadcasts: <BroadcastsPanel deviceCount={data.deviceCount} />,
      }}
    >
      {children}
    </AdminShell>
  );
}
