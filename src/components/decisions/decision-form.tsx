"use client";

import { useState } from "react";
import type { Decision, DecisionInput, DecisionStatus } from "@/lib/domain";
import { Button, Input, Textarea, Select, Field } from "@/components/ui";
import { EditorDialog } from "@/components/layout/editor-dialog";
import { dateKey } from "@/lib/tasks/schedule";

const STATUSES: DecisionStatus[] = ["Decided", "Open", "Revisit"];

function toDateInput(iso: string): string {
  // yyyy-mm-dd for <input type="date">
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? dateKey(new Date()) : date.toISOString().slice(0, 10);
}

export function DecisionForm({
  open,
  initial,
  projects,
  pending,
  error,
  onSubmit,
  onClose,
}: {
  open: boolean;
  initial?: Decision | null;
  projects: { id: string; name: string }[];
  pending: boolean;
  error?: string | null;
  onSubmit: (input: DecisionInput) => void;
  onClose: () => void;
}) {
  const [projectId, setProjectId] = useState(initial?.projectId ?? projects[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [status, setStatus] = useState<DecisionStatus>(initial?.status ?? "Decided");
  const [dateStr, setDateStr] = useState(toDateInput(initial?.dateIso ?? ""));
  const [decision, setDecision] = useState(initial?.decision ?? "");
  const [rationale, setRationale] = useState(initial?.rationale ?? "");
  const [tradeoffs, setTradeoffs] = useState(initial?.tradeoffs ?? "");
  const [tagsStr, setTagsStr] = useState((initial?.tags ?? []).join(", "));

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      projectId: projectId || undefined,
      title,
      status,
      dateIso: new Date(dateStr).toISOString(),
      decision,
      rationale,
      tradeoffs,
      tags: tagsStr
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }

  return (
    <EditorDialog title={initial ? "Edit decision" : "New decision"} onClose={onClose} className="max-w-2xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Project">
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Studio (no project)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as DecisionStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Title">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short name for the decision"
            autoFocus
          />
        </Field>

        <Field label="Decision (the call you made)">
          <Textarea
            rows={2}
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            placeholder="What did you decide? (optional for open decisions)"
          />
        </Field>

        <Field label="Rationale">
          <Textarea
            rows={3}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Why this call?"
          />
        </Field>

        <Field label="Trade-offs">
          <Textarea
            rows={2}
            value={tradeoffs}
            onChange={(e) => setTradeoffs(e.target.value)}
            placeholder="What are you giving up?"
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tags (comma-separated)">
            <Input
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
              placeholder="pricing, gtm"
            />
          </Field>
          <Field label="Date">
            <Input required type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
          </Field>
        </div>

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="subtle" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : initial ? "Save changes" : "Create decision"}
          </Button>
        </div>
      </form>
    </EditorDialog>
  );
}
