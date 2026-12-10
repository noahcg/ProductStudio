"use client";

import type { Ref } from "react";
import { ChevronDown, Pencil, Trash2, X } from "lucide-react";
import type { Task, TaskStatus } from "@/lib/domain";
import styles from "./focus-board.module.css";

const scheduleDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function TaskSchedule({ task, showTime = false }: { task: Task; showTime?: boolean }) {
  if (!task.scheduledDate) return <span>Unscheduled</span>;
  const date = new Date(task.scheduledDate);
  const label = Number.isFinite(date.getTime()) ? scheduleDateFormat.format(date) : task.scheduledDate;
  return (
    <>
      <time dateTime={task.scheduledDate}>{label}</time>
      {showTime && <span> · {task.scheduledTime || "All day"}</span>}
    </>
  );
}

export function TaskDetails({
  ref,
  task,
  pending,
  onClose,
  onStatus,
  onEdit,
  onDelete,
}: {
  ref: Ref<HTMLElement>;
  task: Task;
  pending: boolean;
  onClose: () => void;
  onStatus: (status: TaskStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <section id="workspace-task-detail" ref={ref} tabIndex={-1} aria-labelledby="workspace-task-title" className={styles.taskDetails}
      onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div className={styles.detailHeading}>
        <span>Task details</span>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close task details"><X size={17} /></button>
      </div>
      <h3 id="workspace-task-title">{task.title}</h3>
      <dl className={styles.metadata}>
        <div>
          <dt>Status</dt>
          <dd>
            <label className={styles.filter}>
              <select aria-label="Task status" value={task.status} disabled={pending} onChange={(event) => onStatus(event.target.value as TaskStatus)}>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </dd>
        </div>
        <div><dt>Scheduled</dt><dd><TaskSchedule task={task} showTime /></dd></div>
        {task.source?.label && <div><dt>Source</dt><dd>{task.source.label}</dd></div>}
      </dl>
      <div className={styles.description}>
        <h4>Description</h4>
        <p>{task.description || "No description added."}</p>
      </div>
      <div className={styles.detailActions}>
        <button type="button" className={styles.settingsButton} disabled={pending} onClick={onEdit}><Pencil size={15} /> Edit task</button>
        <button type="button" className={styles.iconButton} disabled={pending} onClick={onDelete} aria-label="Delete task" title="Delete task"><Trash2 size={16} /></button>
      </div>
    </section>
  );
}
