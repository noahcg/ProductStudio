"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Circle } from "lucide-react";
import type { Focus } from "@/lib/domain";
import { LinkButton, WorkspaceSection } from "@/components/ui";
import { openTasksByReminder, taskReminder } from "@/lib/tasks/reminders";
import { cn } from "@/lib/utils";

export function CurrentFocusView({ focus, initialNow }: { focus: Focus; initialNow: string }) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date(initialNow));

  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== "visible") return;
      setNow(new Date());
      router.refresh();
    }
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  const [project, ...goalParts] = focus.title.split(" — ");
  const goal = goalParts.join(" — ");
  const openTasks = openTasksByReminder(focus.tasks, now);
  const href = focus.projectId ? `/projects?project=${encodeURIComponent(focus.projectId)}` : "/projects";

  return (
    <WorkspaceSection
      title="Current focus"
      action={<LinkButton href={href} variant="primary">{focus.projectId ? "Open project" : "Open Products"} <ArrowRight size={16} /></LinkButton>}
    >
      {focus.projectId ? (
        <>
          <h3 className="text-xl font-semibold tracking-tight text-fg">{project}</h3>
          {goal && <p className="mt-1 text-sm text-muted">{goal}</p>}
          {focus.summary && <p className="mt-1 text-sm text-muted">{focus.summary}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span>{focus.priority} priority</span>
            <span className="tabular-nums">{focus.progress}% complete</span>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-3 border-b border-line pb-2">
            <h4 className="text-sm font-semibold">Open tasks</h4>
            <span className="text-xs tabular-nums text-muted">{openTasks.length}</span>
          </div>
          {openTasks.length > 0 ? (
            <ul className="divide-y divide-line">
              {openTasks.map((task) => {
                const reminder = taskReminder(task, now);
                return (
                  <li key={task.id}>
                    <Link href={href} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2 gap-y-1 rounded px-1 py-2.5 hover:bg-surface-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                      <Circle aria-hidden="true" className={cn("mt-1 size-3 shrink-0", task.status === "in_progress" ? "text-accent" : "text-muted")} />
                      <span className="text-sm font-medium">{task.title}</span>
                      <span className={cn("col-start-2 text-xs sm:col-start-3 sm:pt-0.5", reminder?.kind === "Overdue" ? "text-danger" : "text-muted")}>
                        {reminder?.label ?? "Unscheduled"}{task.status === "in_progress" ? " · In progress" : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-3 text-sm text-muted">{focus.tasks.length ? "All tasks complete." : "No tasks yet."}</p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">No project selected for focus.</p>
      )}
    </WorkspaceSection>
  );
}
