import type { Metadata } from "next";
import { connection } from "next/server";
import { getProfile, getStudioStats } from "@/lib/data";
import { WorkspaceSection } from "@/components/ui";
import { CurrentFocus } from "@/components/studio/current-focus";
import { NeedsAttention } from "@/components/studio/needs-attention";
import { RecentActivity } from "@/components/studio/recent-activity";
import { MonthlySpend } from "@/components/studio/monthly-spend";
import { LatestReview } from "@/components/studio/latest-review";
import { MorningProjects } from "@/components/studio/morning-projects";
import { Greeting } from "@/components/studio/greeting";

export const metadata: Metadata = { title: { absolute: "Studio · Product Studio" } };

export default async function StudioPage() {
  await connection();
  const [profile, stats] = await Promise.all([getProfile(), getStudioStats()]);

  return (
    <>
      <Greeting name={profile.name} />
      <div className="app-workspace workspace-layout">
        <div className="workspace-main">
          <CurrentFocus />
          <MorningProjects />
          <RecentActivity />
        </div>
        <aside className="workspace-aside" aria-label="Studio overview">
          <WorkspaceSection title="Overview">
            <dl className="divide-y divide-line text-sm">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-muted">Active projects</dt>
                <dd className="font-semibold tabular-nums">{stats.active}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-muted">Products</dt>
                <dd className="font-semibold tabular-nums">{stats.products}</dd>
              </div>
            </dl>
          </WorkspaceSection>
          <NeedsAttention />
          <LatestReview />
          <MonthlySpend />
        </aside>
      </div>
    </>
  );
}
