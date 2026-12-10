"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import type { Decision, DecisionInput, DecisionStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { PageHeading, Button, Input, Select } from "@/components/ui";
import { filterDecisions } from "./filter";
import { DecisionForm } from "./decision-form";
import {
  createDecisionAction,
  updateDecisionAction,
  deleteDecisionAction,
} from "@/app/decisions/actions";

const statusColors: Record<DecisionStatus, string> = {
  Decided: "text-success",
  Open: "text-info",
  Revisit: "text-warning",
};

const decisionDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

type OptimisticAction =
  | { type: "add"; decision: Decision }
  | { type: "update"; decision: Decision }
  | { type: "remove"; id: string };

type Modal = { mode: "closed" } | { mode: "new" } | { mode: "edit"; decision: Decision };

export function DecisionsView({
  decisions,
  projects,
  initialModal,
}: {
  decisions: Decision[];
  projects: { id: string; name: string }[];
  initialModal?: "new" | null;
}) {
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [status, setStatus] = useState("all");
  const [modal, setModal] = useState<Modal>(initialModal === "new" ? { mode: "new" } : { mode: "closed" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [optimistic, applyOptimistic] = useOptimistic(
    decisions,
    (state: Decision[], action: OptimisticAction) => {
      switch (action.type) {
        case "add":
          return [...state, action.decision];
        case "update":
          return state.map((d) => (d.id === action.decision.id ? action.decision : d));
        case "remove":
          return state.filter((d) => d.id !== action.id);
      }
    }
  );

  const projectName = (id?: string) => projects.find((p) => p.id === id)?.name;
  const filtered = filterDecisions(optimistic, { projectId: projectFilter, query })
    .filter((decision) => status === "all" || decision.status === status);
  const filtering = query.trim() !== "" || projectFilter !== "all" || status !== "all";

  function clearFilters() {
    setQuery("");
    setProjectFilter("all");
    setStatus("all");
  }

  function close() {
    setModal({ mode: "closed" });
    setError(null);
  }

  function submit(input: DecisionInput) {
    setError(null);
    const editing = modal.mode === "edit" ? modal.decision : null;
    startTransition(async () => {
      if (editing) {
        applyOptimistic({ type: "update", decision: { ...editing, ...input } });
        const res = await updateDecisionAction(editing.id, input);
        if (!res.ok) return setError(res.error);
      } else {
        applyOptimistic({
          type: "add",
          decision: { id: `optimistic-${Date.now()}`, ...input },
        });
        const res = await createDecisionAction(input);
        if (!res.ok) return setError(res.error);
      }
      close();
    });
  }

  function remove(d: Decision) {
    if (!confirm(`Delete “${d.title}”? This can't be undone.`)) return;
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "remove", id: d.id });
      const res = await deleteDecisionAction(d.id);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <>
      <PageHeading title="Decisions" subtitle="Record decisions, their rationale, and trade-offs." />
      <div className="app-workspace">
        <div className="workspace-toolbar">
          <div className="relative min-w-0 grow basis-48">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              aria-label="Search decisions"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search decisions…"
              className="bg-bg-elevated pl-9"
            />
          </div>
          <Select aria-label="Filter by project" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} className="w-auto max-w-full bg-bg-elevated">
            <option value="all">All projects</option>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </Select>
          <Select aria-label="Filter by decision status" value={status} onChange={(event) => setStatus(event.target.value)} className="w-auto bg-bg-elevated">
            <option value="all">All statuses</option>
            {Object.keys(statusColors).map((label) => <option key={label}>{label}</option>)}
          </Select>
          <Button variant="primary" onClick={() => { setError(null); setModal({ mode: "new" }); }}>
            <Plus size={16} /> New decision
          </Button>
        </div>
        {error && modal.mode === "closed" && <p role="alert" className="px-5 py-3 text-sm text-danger">{error}</p>}
        <section className="workspace-section" aria-label="Decision log">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">Decision log</h2>
            <span className="text-xs tabular-nums text-muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? "decision" : "decisions"}</span>
          </div>
          {filtered.length > 0 ? (
            <ul className="divide-y divide-line">
              {filtered.map((decision) => (
                <DecisionRow
                  key={decision.id}
                  decision={decision}
                  projectName={projectName(decision.projectId)}
                  pending={pending}
                  onEdit={() => { setError(null); setModal({ mode: "edit", decision }); }}
                  onDelete={() => remove(decision)}
                />
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6">
              <p className="text-sm text-muted">{filtering ? "No decisions match these filters." : "No decisions recorded yet."}</p>
              {filtering && <Button variant="link" onClick={clearFilters}>Clear filters</Button>}
            </div>
          )}
        </section>
      </div>

      <DecisionForm
        key={modal.mode === "edit" ? modal.decision.id : modal.mode}
        open={modal.mode !== "closed"}
        initial={modal.mode === "edit" ? modal.decision : null}
        projects={projects}
        pending={pending}
        error={error}
        onSubmit={submit}
        onClose={close}
      />
    </>
  );
}

function DecisionRow({
  decision,
  projectName,
  pending,
  onEdit,
  onDelete,
}: {
  decision: Decision;
  projectName?: string;
  pending: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const date = new Date(decision.dateIso);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 py-3 sm:gap-4">
      <details className="min-w-0">
        <summary className="cursor-pointer py-1 text-sm font-semibold">
          {decision.title}
          <span className="mt-1 flex flex-wrap gap-x-2 gap-y-1 pl-4 text-xs font-normal text-muted">
            <span>{projectName ?? "Studio"}</span>
            {Number.isFinite(date.getTime()) && <time dateTime={decision.dateIso}>{decisionDate.format(date)}</time>}
            <span className={cn("font-medium", statusColors[decision.status])}>{decision.status}</span>
          </span>
        </summary>
        {decision.decision && <p className="mt-2 whitespace-pre-wrap text-sm text-fg">{decision.decision}</p>}
        {decision.rationale && <p className="mt-3 whitespace-pre-wrap text-sm text-muted"><strong className="font-medium text-fg">Rationale</strong><br />{decision.rationale}</p>}
        {decision.tradeoffs && <p className="mt-2 whitespace-pre-wrap text-sm text-muted"><strong className="font-medium text-fg">Trade-offs</strong><br />{decision.tradeoffs}</p>}
        {decision.tags.length > 0 && <p className="mt-2 text-xs text-muted">{decision.tags.join(" · ")}</p>}
      </details>
      <div className="flex items-center gap-1">
        <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-surface-2" aria-label={`Edit ${decision.title}`} title="Edit decision" onClick={onEdit} disabled={pending}><Pencil size={15} /></Button>
        <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-surface-2 hover:text-danger" aria-label={`Delete ${decision.title}`} title="Delete decision" onClick={onDelete} disabled={pending}><Trash2 size={15} /></Button>
      </div>
    </li>
  );
}
