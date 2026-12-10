"use client";

import { useOptimistic, useState, useTransition } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import type {
  RoadmapItem,
  RoadmapInput,
  RoadmapColumn,
  RoadmapStatus,
  Product,
  Project,
} from "@/lib/domain";
import { cn } from "@/lib/utils";
import { PageHeading, Button, Select, LinkButton } from "@/components/ui";
import { COLUMNS, inColumn, moveItem, reorderItem } from "./roadmap-ops";
import { RoadmapForm } from "./roadmap-form";
import {
  createRoadmapAction,
  updateRoadmapAction,
  deleteRoadmapAction,
  moveRoadmapAction,
  reorderRoadmapAction,
} from "@/app/roadmaps/actions";

const columnTitles: Record<RoadmapColumn, string> = { now: "Now", next: "Next", later: "Later" };
const effortLabel: Record<string, string> = { S: "Small", M: "Medium", L: "Large" };
const statusLabel: Record<RoadmapStatus, string> = {
  planned: "Planned",
  in_progress: "In progress",
  done: "Done",
};
type OptimisticAction =
  | { type: "add"; item: RoadmapItem }
  | { type: "update"; item: RoadmapItem }
  | { type: "remove"; id: string }
  | { type: "set"; items: RoadmapItem[] };

type Modal =
  | { mode: "closed" }
  | { mode: "new"; column: RoadmapColumn }
  | { mode: "edit"; item: RoadmapItem };

export function RoadmapsView({
  items,
  products,
  projects,
}: {
  items: RoadmapItem[];
  products: Product[];
  projects: Project[];
}) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [modal, setModal] = useState<Modal>({ mode: "closed" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [optimistic, applyOptimistic] = useOptimistic(
    items,
    (state: RoadmapItem[], action: OptimisticAction) => {
      switch (action.type) {
        case "add":
          return [...state, action.item];
        case "update":
          return state.map((i) => (i.id === action.item.id ? action.item : i));
        case "remove":
          return state.filter((i) => i.id !== action.id);
        case "set":
          return action.items;
      }
    }
  );

  const projectMeta = (id?: string) => projects.find((p) => p.id === id);
  const filtered = optimistic.filter((item) => item.productId === productId);

  function close() {
    setModal({ mode: "closed" });
    setError(null);
  }

  function submit(input: RoadmapInput) {
    setError(null);
    const editing = modal.mode === "edit" ? modal.item : null;
    startTransition(async () => {
      if (editing) {
        applyOptimistic({ type: "update", item: { ...editing, ...input } });
        const res = await updateRoadmapAction(editing.id, input);
        if (!res.ok) return setError(res.error);
      } else {
        const nextOrder = optimistic.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 1;
        applyOptimistic({
          type: "add",
          item: { id: `optimistic-${Date.now()}`, sortOrder: nextOrder, ...input },
        });
        const res = await createRoadmapAction(input);
        if (!res.ok) return setError(res.error);
      }
      close();
    });
  }

  function remove(item: RoadmapItem) {
    if (!confirm(`Delete “${item.title}”?`)) return;
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "remove", id: item.id });
      const res = await deleteRoadmapAction(item.id);
      if (!res.ok) setError(res.error);
    });
  }

  function move(item: RoadmapItem, column: RoadmapColumn) {
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "set", items: moveItem(optimistic, item.id, column).items });
      const res = await moveRoadmapAction(item.id, column);
      if (!res.ok) setError(res.error);
    });
  }

  function reorder(item: RoadmapItem, direction: "up" | "down") {
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "set", items: reorderItem(optimistic, item.id, direction).items });
      const res = await reorderRoadmapAction(item.id, direction);
      if (!res.ok) setError(res.error);
    });
  }

  function addInitiative(column: RoadmapColumn) {
    setError(null);
    setModal({ mode: "new", column });
  }

  return (
    <>
      <PageHeading title="Roadmap" subtitle="Plan what ships now, next, and later for each product." />

      <div className="app-workspace">
        {products.length === 0 ? (
          <div className="workspace-section flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Create a product to start its roadmap.</p>
            <LinkButton href="/projects" variant="primary">Open Products</LinkButton>
          </div>
        ) : (
          <>
            <div className="workspace-toolbar justify-between">
              <label className="flex min-w-0 flex-wrap items-center gap-3 text-sm font-medium">
                Product
                <Select value={productId} onChange={(event) => { setProductId(event.target.value); setError(null); }} className="w-auto max-w-full bg-bg-elevated">
                  {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                </Select>
              </label>
              <Button variant="primary" onClick={() => addInitiative("now")}><Plus size={16} /> New initiative</Button>
            </div>
            {error && modal.mode === "closed" && <p role="alert" className="border-b border-line px-5 py-3 text-sm text-danger">{error}</p>}
            <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {COLUMNS.map((column) => {
                const initiatives = inColumn(filtered, column);
                return (
                  <section key={column} className="min-w-0 px-3 py-4 sm:px-4 lg:min-h-96">
                    <div className="mb-2 flex items-center justify-between gap-2 px-2">
                      <h2 className="text-base font-semibold">{columnTitles[column]} <span className="ml-1 text-xs font-normal tabular-nums text-muted">{initiatives.length}</span></h2>
                      <Button variant="ghost" aria-label={`Add initiative to ${columnTitles[column]}`} title="Add initiative" onClick={() => addInitiative(column)}><Plus size={16} /></Button>
                    </div>
                    {initiatives.length === 0 ? <p className="border-t border-line px-2 py-4 text-sm text-muted">No initiatives</p> : (
                      <ul className="divide-y divide-line border-t border-line">
                        {initiatives.map((item, index) => (
                          <RoadmapRow
                            key={item.id}
                            item={item}
                            project={projectMeta(item.projectId)}
                            canUp={index > 0}
                            canDown={index < initiatives.length - 1}
                            pending={pending}
                            onEdit={() => { setError(null); setModal({ mode: "edit", item }); }}
                            onDelete={() => remove(item)}
                            onMove={(target) => move(item, target)}
                            onReorder={(direction) => reorder(item, direction)}
                          />
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>

      <RoadmapForm
        key={modal.mode === "edit" ? modal.item.id : `${modal.mode}-${productId}-${modal.mode === "new" ? modal.column : ""}`}
        open={modal.mode !== "closed"}
        initial={modal.mode === "edit" ? modal.item : null}
        defaultProductId={productId}
        defaultColumn={modal.mode === "new" ? modal.column : "now"}
        products={products}
        projects={projects.map((p) => ({ id: p.id, name: p.name, productId: p.productId }))}
        pending={pending}
        error={error}
        onSubmit={submit}
        onClose={close}
      />
    </>
  );
}

const targetDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function RoadmapRow({
  item,
  project,
  canUp,
  canDown,
  pending,
  onEdit,
  onDelete,
  onMove,
  onReorder,
}: {
  item: RoadmapItem;
  project?: Project;
  canUp: boolean;
  canDown: boolean;
  pending: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (column: RoadmapColumn) => void;
  onReorder: (direction: "up" | "down") => void;
}) {
  const date = item.targetDate ? new Date(item.targetDate) : null;
  const control = "h-8 w-8 p-0 hover:bg-surface-2";

  return (
    <li className="px-2 py-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="py-1 text-sm font-semibold text-fg">{item.title}</h3>
        <div className="flex shrink-0">
          <Button variant="ghost" className={control} aria-label={`Edit ${item.title}`} title="Edit initiative" disabled={pending} onClick={onEdit}><Pencil size={14} /></Button>
          <Button variant="ghost" className={cn(control, "hover:text-danger")} aria-label={`Delete ${item.title}`} title="Delete initiative" disabled={pending} onClick={onDelete}><Trash2 size={14} /></Button>
        </div>
      </div>
      {item.description && <p className="whitespace-pre-wrap text-sm text-muted">{item.description}</p>}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        <span className={item.status === "done" ? "text-success" : undefined}>{statusLabel[item.status]}</span>
        <span className={item.priority === "High" ? "text-warning" : undefined}>{item.priority} priority</span>
        <span>{effortLabel[item.effort]} effort</span>
        {item.tag === "milestone" && <span>Milestone</span>}
        {date && item.targetDate && Number.isFinite(date.getTime()) && <time dateTime={item.targetDate}>{targetDateFormat.format(date)}</time>}
      </div>
      {project && <LinkButton href={`/projects?project=${encodeURIComponent(project.id)}`} className="mt-2 text-xs">Delivery: {project.name}</LinkButton>}
      <div className="mt-3 flex flex-wrap items-center gap-1">
        <Select
          aria-label={`Move ${item.title} to column`}
          disabled={pending}
          value=""
          className="w-auto py-1 text-xs"
          onChange={(event) => onMove(event.target.value as RoadmapColumn)}
        >
          <option value="" disabled>Move to…</option>
          {COLUMNS.filter((column) => column !== item.column).map((column) => <option key={column} value={column}>{columnTitles[column]}</option>)}
        </Select>
        {canUp && <Button variant="ghost" className={control} disabled={pending} aria-label={`Move ${item.title} up`} title="Move up" onClick={() => onReorder("up")}><ChevronUp size={16} /></Button>}
        {canDown && <Button variant="ghost" className={control} disabled={pending} aria-label={`Move ${item.title} down`} title="Move down" onClick={() => onReorder("down")}><ChevronDown size={16} /></Button>}
      </div>
    </li>
  );
}
