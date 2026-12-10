import { ArrowRight } from "lucide-react";
import { getActivity, getProjectMap } from "@/lib/data";
import type { Activity, Project } from "@/lib/domain";
import { LinkButton, WorkspaceSection } from "@/components/ui";
import { activityIcons } from "@/components/icons";
import { relativeTime } from "@/lib/utils";

export async function RecentActivity() {
  const [activity, projectMap] = await Promise.all([getActivity(), getProjectMap()]);
  return (
    <WorkspaceSection title="Recent activity" action={<LinkButton href="/signals#activity">View activity <ArrowRight size={14} /></LinkButton>}>
      <ActivityRows activity={activity.slice(0, 6)} projectMap={projectMap} />
    </WorkspaceSection>
  );
}

export function ActivityRows({ activity, projectMap }: { activity: Activity[]; projectMap: Map<string, Project> }) {
  if (activity.length === 0) return <p className="text-sm text-muted">No activity logged yet.</p>;

  return (
    <ul className="divide-y divide-line">
      {activity.map((item) => {
        const Icon = activityIcons[item.kind];
        const project = item.projectId ? projectMap.get(item.projectId) : undefined;
        return (
          <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-2.5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
            <div>
              <p className="text-sm font-medium">{item.title}</p>
              <p className="mt-0.5 text-xs text-muted">{project?.name ?? "System"}</p>
            </div>
            <time dateTime={item.whenIso} className="col-start-2 text-xs text-muted sm:col-start-3 sm:pt-0.5">{relativeTime(item.whenIso)}</time>
          </li>
        );
      })}
    </ul>
  );
}
