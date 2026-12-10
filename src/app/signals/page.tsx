import type { Metadata } from "next";
import { getSignals, getIntegrations, getActivity, getAlerts, getProjectMap, getGeneratedSignals } from "@/lib/data";
import { LinkButton, PageHeading, WorkspaceSection } from "@/components/ui";
import { ActivityRows } from "@/components/studio/recent-activity";
import { severityMeta } from "@/components/signals/severity";
import { integrationIcons } from "@/components/icons";
import type { SignalSource } from "@/lib/signals/engine";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Signals" };

const groups: { title: string; sources: SignalSource[] }[] = [
  { title: "Projects", sources: ["signals_engine", "github_integration"] },
  { title: "Domains", sources: ["domain_monitor"] },
  { title: "Deployments", sources: ["vercel_integration"] },
  { title: "Supabase", sources: ["supabase_integration"] },
];

export default async function SignalsPage() {
  const [signals, integrations, activity, alerts, projectMap, generated] = await Promise.all([
    getSignals(), getIntegrations(), getActivity(), getAlerts(), getProjectMap(), getGeneratedSignals(),
  ]);
  const needsAttention = generated.filter((signal) => signal.severity === "warning" || signal.severity === "critical").length;

  return (
    <>
      <PageHeading title="Signals" subtitle="Monitor project risks, domains, deployments, and connected services." />
      <div className="app-workspace workspace-layout">
        <div className="workspace-main">
          <WorkspaceSection title="Observations" action={<span className={cn("text-xs tabular-nums", needsAttention ? "text-warning" : "text-muted")}>{needsAttention ? `${needsAttention} need attention` : "No warnings or critical issues"}</span>}>
            <div className="divide-y divide-line border-y border-line">
              {groups.map(({ title, sources }) => {
                const items = generated
                  .filter((signal) => sources.includes(signal.source))
                  .sort((a, b) => severityMeta[b.severity].rank - severityMeta[a.severity].rank);
                return (
                  <details key={title} className="py-2.5" open={items.length > 0}>
                    <summary className="cursor-pointer rounded px-1 py-1 text-sm font-semibold">
                      {title} <span className="ml-1 text-xs font-normal tabular-nums text-muted">{items.length}</span>
                    </summary>
                    {items.length === 0 ? <p className="px-1 py-2 text-sm text-muted">No observations reported.</p> : (
                      <ul className="ml-4 divide-y divide-line">
                        {items.map((signal) => {
                          const project = signal.projectId ? projectMap.get(signal.projectId) : undefined;
                          const severity = severityMeta[signal.severity];
                          return (
                            <li key={signal.id} className="py-3">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                <h3 className="text-sm font-medium">{signal.title}</h3>
                                <span className={cn("text-xs font-medium", signal.severity === "critical" ? "text-danger" : signal.severity === "warning" ? "text-warning" : "text-muted")}>{severity.label}</span>
                              </div>
                              {project && <LinkButton href={`/projects?project=${encodeURIComponent(project.id)}`} className="mt-1 text-xs">{project.name}</LinkButton>}
                              <p className="mt-1 text-sm text-muted">{signal.description}</p>
                              {signal.recommendation && <p className="mt-1 text-xs text-muted">{signal.recommendation}</p>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </details>
                );
              })}
            </div>
          </WorkspaceSection>
          <WorkspaceSection id="activity" title="Activity" className="scroll-mt-32">
            <ActivityRows activity={activity} projectMap={projectMap} />
          </WorkspaceSection>
        </div>
        <aside className="workspace-aside" aria-label="Services and alerts">
          <WorkspaceSection id="alerts" title="Open alerts" className="scroll-mt-32">
            {alerts.length === 0 ? <p className="text-sm text-muted">No open alerts.</p> : (
              <ul className="divide-y divide-line">
                {alerts.map((alert) => (
                  <li key={alert.id} className="py-2.5">
                    <p className="text-sm font-medium">{alert.title}</p>
                    <p className="mt-1 text-xs text-muted">{alert.detail}</p>
                    {alert.meta && <p className="mt-1 text-xs text-muted">{alert.meta}</p>}
                  </li>
                ))}
              </ul>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Service health">
            {signals.length === 0 ? <p className="text-sm text-muted">No service health reports.</p> : (
              <ul className="divide-y divide-line">
                {signals.map((signal) => (
                  <li key={signal.id} className="py-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="text-sm font-medium">{signal.service}</span>
                      <span className={cn("text-xs font-medium", signal.level === "ok" ? "text-success" : signal.level === "warn" ? "text-warning" : "text-danger")}>
                        {signal.level === "ok" ? "Operational" : signal.level === "warn" ? "Watch" : "Down"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{signal.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Integrations">
            {integrations.length === 0 ? <p className="text-sm text-muted">No integrations recorded.</p> : (
              <ul className="divide-y divide-line">
                {integrations.map((integration) => {
                  const Icon = integrationIcons[integration.key];
                  return (
                    <li key={integration.key} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 text-sm">
                      <span className="inline-flex items-center gap-2"><Icon aria-hidden="true" size={15} className="text-muted" />{integration.name}</span>
                      <span className={integration.connected ? "text-xs text-success" : "text-xs text-muted"}>{integration.connected ? "Connected" : "Off"}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </WorkspaceSection>
        </aside>
      </div>
    </>
  );
}
