import { getAlerts } from "@/lib/data";
import { LinkButton, WorkspaceSection } from "@/components/ui";

export async function NeedsAttention() {
  const alerts = await getAlerts();

  return (
    <WorkspaceSection title="Open alerts" action={<LinkButton href="/signals#alerts">View alerts</LinkButton>}>
      {alerts.length === 0 ? <p className="text-sm text-muted">No open alerts.</p> : (
        <ul className="divide-y divide-line">
          {alerts.map((alert) => (
            <li key={alert.id} className="py-2.5">
              <p className="text-sm font-medium text-fg">{alert.title}</p>
              <p className="mt-1 text-xs text-muted">{alert.detail}</p>
              {alert.meta && <p className="mt-1 text-xs text-muted">{alert.meta}</p>}
              <LinkButton href={alert.kind === "domain" ? "/money" : "/roadmaps"} className="mt-2 text-xs">{alert.cta}</LinkButton>
            </li>
          ))}
        </ul>
      )}
    </WorkspaceSection>
  );
}
