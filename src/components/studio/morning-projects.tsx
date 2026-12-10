import { ArrowRight } from "lucide-react";
import { getMilestones, getProducts, getProjects, getProjectHealth, getTasks } from "@/lib/data";
import { taskStats } from "@/lib/tasks/stats";
import { LinkButton, WorkspaceSection } from "@/components/ui";

export async function MorningProjects() {
  const [products, projects, milestones, tasks, health] = await Promise.all([
    getProducts(),
    getProjects(),
    getMilestones(),
    getTasks(),
    getProjectHealth(),
  ]);

  return (
    <WorkspaceSection title="Projects" action={<LinkButton href="/projects">Manage products <ArrowRight size={14} /></LinkButton>}>
      {projects.length === 0 ? <p className="text-sm text-muted">No projects yet.</p> : (
        <ul className="divide-y divide-line">
          {projects.map((project) => {
            const product = products.find((item) => item.id === project.productId);
            const milestone = milestones.find((item) => item.projectId === project.id && item.status === "active");
            const goal = (milestone?.title ?? project.nextMilestone ?? "").trim();
            const projectTasks = tasks.filter((task) => task.projectId === project.id);
            const open = projectTasks.filter((task) => task.status !== "completed");
            const progress = projectTasks.length ? taskStats(projectTasks).progress : project.progress;
            const projectHealth = health.find((item) => item.project.id === project.id);
            const href = `/projects?project=${encodeURIComponent(project.id)}`;
            return (
              <li key={project.id} className="py-3">
                <div className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
                  <div>
                    <LinkButton href={href} className="font-semibold">{project.name}</LinkButton>
                    <p className="mt-1 text-xs text-muted">{[product?.name, goal.toLowerCase() !== project.name.trim().toLowerCase() ? goal : null].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="flex flex-wrap gap-x-3 text-xs tabular-nums text-muted sm:justify-end sm:pt-0.5">
                    <span>{progress}% complete</span>
                    {projectHealth && <span>{projectHealth.status}</span>}
                  </p>
                </div>
                {open.length === 0 ? <p className="mt-2 text-xs text-muted">No open tasks</p> : (
                  <details className="mt-2 text-xs">
                    <summary className="w-fit cursor-pointer text-muted">{open.length} open {open.length === 1 ? "task" : "tasks"}</summary>
                    <ul className="ml-4 mt-2 list-disc space-y-1.5 text-fg marker:text-muted">
                      {open.slice(0, 4).map((task) => (
                        <li key={task.id}>{task.title}{task.status === "in_progress" && <span className="ml-2 text-muted">In progress</span>}</li>
                      ))}
                    </ul>
                    {open.length > 4 && <LinkButton href={href} className="mt-2 text-xs">View all tasks</LinkButton>}
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </WorkspaceSection>
  );
}
