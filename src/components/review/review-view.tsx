import type { WeeklyReview, StoredReview } from "@/lib/review/types";
import { LinkButton, PageHeading, Progress, WorkspaceSection } from "@/components/ui";
import { severityMeta } from "@/components/signals/severity";
import { cn } from "@/lib/utils";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Change({ value, suffix = "" }: { value: number; suffix?: string }) {
  return (
    <span className={cn("whitespace-nowrap font-medium tabular-nums", value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-muted")}>
      {value > 0 ? "+" : ""}{value}{suffix}
    </span>
  );
}

export function ReviewView({ review, history }: { review: WeeklyReview; history: StoredReview[] }) {
  const { recommendation, tasks, activity, roadmap, momentum } = review;
  const strongest = momentum.strongest;
  const weakest = momentum.weakest?.projectId !== strongest?.projectId ? momentum.weakest : undefined;

  return (
    <>
      <PageHeading title="Weekly Review" subtitle={`${formatDate(review.periodStartIso)} – ${formatDate(review.periodEndIso)}`} />
      <div className="app-workspace workspace-layout">
        <div className="workspace-main">
          <WorkspaceSection title="Summary">
            <div className="space-y-2 text-sm leading-relaxed text-muted">
              {review.executiveSummary.map((line, index) => <p key={index}>{line}</p>)}
            </div>
          </WorkspaceSection>
          <WorkspaceSection title="Projects">
            {review.projects.length === 0 ? <p className="text-sm text-muted">No projects to review.</p> : (
              <ul className="divide-y divide-line">
                {review.projects.map((project) => (
                  <li key={project.projectId} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <LinkButton href={`/projects?project=${encodeURIComponent(project.projectId)}`} className="font-semibold">{project.projectName}</LinkButton>
                      <span className="text-xs text-muted">{project.status}</span>
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
                      <div><dt className="text-muted">Tasks completed</dt><dd className="mt-0.5 font-semibold tabular-nums">{project.tasksCompleted}</dd></div>
                      <div><dt className="text-muted">Health</dt><dd className="mt-0.5 tabular-nums">{project.healthCurrent}/100 {project.healthDelta !== 0 && <span className="ml-1"><Change value={project.healthDelta} /></span>}</dd></div>
                      <div><dt className="text-muted">Decisions</dt><dd className="mt-0.5 font-semibold tabular-nums">{project.newDecisions}</dd></div>
                      <div><dt className="text-muted">Warnings</dt><dd className="mt-0.5 font-semibold tabular-nums">{project.signalCount}</dd></div>
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Milestones">
            {review.milestones.length === 0 ? <p className="text-sm text-muted">No milestones to review.</p> : (
              <ul className="divide-y divide-line">
                {review.milestones.map((milestone) => (
                  <li key={milestone.projectId} className="py-3">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div><h3 className="text-sm font-medium">{milestone.title}</h3><p className="text-xs text-muted">{milestone.projectName}</p></div>
                      <span className="text-xs tabular-nums text-muted">{milestone.current}% complete {milestone.delta !== 0 && <span className="ml-1"><Change value={milestone.delta} suffix=" pp" /></span>}</span>
                    </div>
                    <Progress color="var(--success)" value={milestone.current} className="h-1 rounded-none" />
                  </li>
                ))}
              </ul>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Decisions" action={<LinkButton href="/decisions">Open decision log</LinkButton>}>
            {review.decisions.length === 0 ? <p className="text-sm text-muted">No decisions recorded this period.</p> : (
              <ul className="divide-y divide-line">
                {review.decisions.map((decision, index) => (
                  <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5">
                    <div><p className="text-sm font-medium">{decision.title}</p><p className="text-xs text-muted">{decision.projectName}</p></div>
                    <span className="text-xs text-muted">{decision.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </WorkspaceSection>
          <WorkspaceSection title="Signals" action={<LinkButton href="/signals">Open signals</LinkButton>}>
            {review.signals.length === 0 ? <p className="text-sm text-muted">No signals reported this period.</p> : (
              <div className="divide-y divide-line">
                {review.signals.map((group) => (
                  <section key={group.severity} className="py-2.5">
                    <h3 className="text-sm font-medium">{severityMeta[group.severity].label} <span className="ml-1 text-xs tabular-nums text-muted">{group.count}</span></h3>
                    <ul className="mt-1 space-y-1 text-xs text-muted">
                      {group.items.map((item, index) => <li key={index}>{item.title}{item.projectName && ` · ${item.projectName}`}</li>)}
                      {group.count > group.items.length && <li>{group.count - group.items.length} more</li>}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </WorkspaceSection>
          {history.length > 0 && (
            <WorkspaceSection title="Earlier reviews">
              <ul className="divide-y divide-line">
                {history.map((item) => (
                  <li key={item.id} className="py-2.5">
                    <details>
                      <summary className="cursor-pointer text-sm font-medium">{formatDate(item.periodStartIso)} – {formatDate(item.periodEndIso)}</summary>
                      <p className="mt-2 text-sm text-muted">{item.summary}</p>
                      {item.recommendation && <p className="mt-1 text-xs text-muted">{item.recommendation}</p>}
                    </details>
                  </li>
                ))}
              </ul>
            </WorkspaceSection>
          )}
        </div>
        <aside className="workspace-aside" aria-label="Review totals">
          {recommendation.projectId && (
            <WorkspaceSection title="Focus for next week">
              <LinkButton href={`/projects?project=${encodeURIComponent(recommendation.projectId)}`} className="font-semibold">{recommendation.projectName}</LinkButton>
              <p className="mt-1 text-sm text-muted">{recommendation.reason}</p>
            </WorkspaceSection>
          )}
          <WorkspaceSection title="Tasks">
            <ReportTotals rows={[["Completed", tasks.completed], ["Created", tasks.created], ["Open", tasks.open], ["Reopened", tasks.reopened]]} />
          </WorkspaceSection>
          <WorkspaceSection title="Activity">
            <ReportTotals rows={[["Commits", activity.commits], ["Deployments", activity.deployments], ["Milestone updates", activity.milestoneUpdates]]} />
          </WorkspaceSection>
          <WorkspaceSection title="Roadmap">
            <ReportTotals rows={[["Now", roadmap.now], ["Next", roadmap.next], ["Later", roadmap.later]]} />
            {roadmap.movements.length > 0 && <ul className="mt-2 space-y-1 text-xs text-muted">{roadmap.movements.map((movement, index) => <li key={index}>{movement}</li>)}</ul>}
          </WorkspaceSection>
          {(strongest || weakest) && (
            <WorkspaceSection title="Momentum">
              <dl className="space-y-3">
                {strongest && <div><dt className="text-xs text-muted">Strongest</dt><dd className="text-sm font-medium">{strongest.projectName}</dd><dd className="mt-1 text-xs text-muted">{strongest.reason}</dd></div>}
                {weakest && <div><dt className="text-xs text-muted">Weakest</dt><dd className="text-sm font-medium">{weakest.projectName}</dd><dd className="mt-1 text-xs text-muted">{weakest.reason}</dd></div>}
              </dl>
            </WorkspaceSection>
          )}
        </aside>
      </div>
    </>
  );
}

function ReportTotals({ rows }: { rows: [string, number][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-muted">{label}</dt><dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
