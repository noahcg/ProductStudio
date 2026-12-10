import { getWeeklyReview } from "@/lib/data";
import { LinkButton, WorkspaceSection } from "@/components/ui";

export async function LatestReview() {
  const review = await getWeeklyReview("7d");
  const changed = review.healthChanges.filter((project) => project.direction !== "stable").length;

  return (
    <WorkspaceSection title="Weekly review" action={<LinkButton href="/review">Open review</LinkButton>}>
      <dl className="divide-y divide-line text-sm">
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-muted">Tasks completed</dt>
          <dd className="font-medium tabular-nums">{review.tasks.completed}</dd>
        </div>
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-muted">Project health changes</dt>
          <dd className="font-medium tabular-nums">{changed}</dd>
        </div>
      </dl>
    </WorkspaceSection>
  );
}
