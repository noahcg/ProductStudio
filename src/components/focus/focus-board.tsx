"use client";

import type { Appointment } from "@/lib/domain/appointment";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Folder,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import type { Task, TaskInput, TaskStatus, Product, ProductInput, Project, ProjectInput, Milestone, Domain } from "@/lib/domain";
import type { ProjectHealth } from "@/lib/health/engine";
import type { VercelProjectStatus } from "@/lib/integrations/vercel/types";
import type { SupabaseProjectStatus } from "@/lib/integrations/supabase/types";
import { taskStats } from "@/lib/tasks/stats";
import { setLocalStorageValue, useLocalStorageValue } from "@/lib/client-store";
import { PageHeading } from "@/components/ui";
import { projectIcons } from "@/components/icons";
import { MeetingNotes } from "@/components/studio/meeting-notes";
import { ProjectForm } from "@/components/projects/project-form";
import { ProductForm } from "@/components/products/product-form";
import { TaskCalendar } from "./task-calendar";
import { TaskForm } from "./task-form";
import { TaskDetails, TaskSchedule } from "./task-details";
import styles from "./focus-board.module.css";
import { HealthSummary } from "./health-summary";
import { DomainPanel } from "./domain-panel";
import { DeploymentPanel } from "./deployment-panel";
import { SupabasePanel } from "./supabase-panel";
import { ServiceGuide } from "./service-guide";
import {
  createTaskAction,
  updateTaskAction,
  deleteTaskAction,
  setTaskStatusAction,
} from "@/app/focus/actions";
import {
  createProjectAction,
  createProductAction,
  updateProductAction,
  updateProjectAction,
  deleteProjectAction,
} from "@/app/projects/actions";

type OptimisticAction =
  | { type: "add"; task: Task }
  | { type: "update"; task: Task }
  | { type: "remove"; id: string };

type TaskModal = { mode: "closed" } | { mode: "new"; date?: string } | { mode: "edit"; task: Task };
type ProjectModal = { mode: "closed" } | { mode: "new" } | { mode: "edit"; project: Project };

const selectedProductStorageKey = "product-studio-selected-product";

type WorkspaceView = "tasks" | "calendar" | "notes" | "services";

const views = [
  { id: "tasks", label: "Tasks" },
  { id: "calendar", label: "Calendar" },
  { id: "notes", label: "Meeting notes" },
  { id: "services", label: "Services" },
] as const;

interface FocusBoardProps {
  products: Product[];
  projects: Project[];
  milestones: Milestone[];
  tasks: Task[];
  appointments: Appointment[];
  health: ProjectHealth[];
  domains: Domain[];
  vercel: Record<string, VercelProjectStatus>;
  supabase: Record<string, SupabaseProjectStatus>;
}

export function FocusBoard(props: FocusBoardProps) {
  const params = useSearchParams();
  const productId = params.get("product");
  const projectId = params.get("project");
  return <ProductWorkspace key={JSON.stringify([productId, projectId])} {...props} productIdFromUrl={productId} projectIdFromUrl={projectId} />;
}

function ProductWorkspace({
  products,
  projects,
  milestones,
  tasks,
  appointments,
  health,
  domains,
  vercel,
  supabase,
  productIdFromUrl,
  projectIdFromUrl,
}: FocusBoardProps & { productIdFromUrl: string | null; projectIdFromUrl: string | null }) {
  const persistedProductId = useLocalStorageValue(selectedProductStorageKey);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState(projectIdFromUrl ?? "");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [view, setView] = useState<WorkspaceView>("tasks");
  const taskDetails = useRef<HTMLElement>(null);
  const [taskModal, setTaskModal] = useState<TaskModal>({ mode: "closed" });
  const [projectModal, setProjectModal] = useState<ProjectModal>({ mode: "closed" });
  const [productModal, setProductModal] = useState<"new" | Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const linkedProject = projects.find((project) => project.id === projectIdFromUrl);
  const activeProductId = [selectedProductId, productIdFromUrl, linkedProject?.productId, persistedProductId]
    .find((id) => products.some((product) => product.id === id))
    ?? projects[0]?.productId ?? products[0]?.id ?? "";

  const [optimistic, applyOptimistic] = useOptimistic(tasks, (state: Task[], a: OptimisticAction) => {
    switch (a.type) {
      case "add":
        return [...state, a.task];
      case "update":
        return state.map((t) => (t.id === a.task.id ? a.task : t));
      case "remove":
        return state.filter((t) => t.id !== a.id);
    }
  });

  const projectsForProduct = projects.filter((p) => p.productId === activeProductId);
  const selectedProduct = products.find((p) => p.id === activeProductId);
  const project = projectsForProduct.find((p) => p.id === selectedId) ?? projectsForProduct[0];
  const effectiveSelectedId = project?.id ?? selectedId;
  const milestone =
    milestones.find((m) => m.projectId === effectiveSelectedId && m.status === "active") ??
    milestones.find((m) => m.projectId === effectiveSelectedId);
  const goalTitle = milestone?.title ?? project?.nextMilestone ?? "";
  const goalDuplicatesProject = Boolean(project && sameLabel(goalTitle, project.name));
  const projectTasks = optimistic.filter((t) => t.projectId === effectiveSelectedId);
  const viewedTask = projectTasks.find((task) => task.id === selectedTaskId);
  const stats = taskStats(projectTasks);
  const selectedHealth = health.find((h) => h.project.id === effectiveSelectedId);
  const selectedDomains = domains.filter((d) => d.projectId === effectiveSelectedId);
  const selectedDeployment = vercel[effectiveSelectedId];
  const selectedSupabase = supabase[effectiveSelectedId];

  function close() {
    setTaskModal({ mode: "closed" });
    setError(null);
  }

  function submitTask(fields: Omit<TaskInput, "projectId" | "milestoneId">) {
    if (!project) return;
    setError(null);
    const editing = taskModal.mode === "edit" ? taskModal.task : null;
    const input: TaskInput = {
      projectId: editing?.projectId ?? project.id,
      milestoneId: editing ? editing.milestoneId : milestone?.id,
      ...fields,
    };
    startTransition(async () => {
      if (editing) {
        applyOptimistic({ type: "update", task: { ...editing, ...input } });
        const res = await updateTaskAction(editing.id, input);
        if (!res.ok) return setError(res.error);
      } else {
        applyOptimistic({
          type: "add",
          task: { id: `optimistic-${Date.now()}`, createdAt: new Date().toISOString(), ...input },
        });
        const res = await createTaskAction(input);
        if (!res.ok) return setError(res.error);
      }
      close();
    });
  }

  function setStatus(task: Task, status: TaskStatus) {
    setError(null);
    startTransition(async () => {
      applyOptimistic({
        type: "update",
        task: { ...task, status, completedAt: status === "completed" ? new Date().toISOString() : undefined },
      });
      const res = await setTaskStatusAction(task.id, status);
      if (!res.ok) setError(res.error);
    });
  }

  function removeTask(task: Task) {
    if (!confirm(`Delete “${task.title}”?`)) return;
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "remove", id: task.id });
      const res = await deleteTaskAction(task.id);
      if (!res.ok) return setError(res.error);
      setSelectedTaskId(null);
    });
  }

  function submitProject(input: ProjectInput) {
    setProjectError(null);
    const editing = projectModal.mode === "edit" ? projectModal.project : null;
    startTransition(async () => {
      if (editing) {
        const res = await updateProjectAction(editing.id, input);
        if (!res.ok) return setProjectError(res.error);
        setSelectedId(editing.id);
      } else {
        const res = await createProjectAction({ ...input, productId: activeProductId });
        if (!res.ok) return setProjectError(res.error);
        if (res.projectId) selectProject(res.projectId);
      }
      setProjectModal({ mode: "closed" });
    });
  }

  function submitProduct(input: ProductInput) {
    setProjectError(null);
    startTransition(async () => {
      const editing = productModal && productModal !== "new" ? productModal : null;
      const res = editing ? await updateProductAction(editing.id, input) : await createProductAction(input);
      if (!res.ok) return setProjectError(res.error);
      if (!editing && res.projectId) {
        setSelectedProductId(res.projectId);
        setLocalStorageValue(selectedProductStorageKey, res.projectId);
        selectProject("");
      }
      setProductModal(null);
    });
  }

  function selectProduct(id: string) {
    if (id === activeProductId) return;
    setSelectedProductId(id);
    setLocalStorageValue(selectedProductStorageKey, id);
    selectProject(projects.find((project) => project.productId === id)?.id ?? "");
  }

  function selectProject(id: string) {
    setSelectedId(id);
    setSelectedTaskId(null);
    setView("tasks");
    setError(null);
    setProjectError(null);
  }

  function openTask(task: Task) {
    setSelectedTaskId(task.id);
    requestAnimationFrame(() => taskDetails.current?.focus());
  }

  function closeTaskDetails() {
    setSelectedTaskId(null);
    const trigger = viewedTask && document.getElementById(taskTitleId(viewedTask));
    (trigger || document.getElementById("workspace-task-search"))?.focus();
  }

  function removeProject() {
    if (!project) return;
    if (!confirm(`Delete “${project.name}” and all of its tasks, goals, and notes?`)) return;
    const nextProject = projectsForProduct.find((p) => p.id !== project.id);
    startTransition(async () => {
      const res = await deleteProjectAction(project.id);
      if (!res.ok) return setProjectError(res.error);
      selectProject(nextProject?.id ?? "");
      setProjectModal({ mode: "closed" });
    });
  }

  return (
    <div className="space-y-6">
      <PageHeading title="Products" subtitle="Organize your products, then open a project to manage its tasks and operational context." />

      <div className={styles.workspace}>
        <ProjectSwitcher
          products={products}
          projects={projectsForProduct}
          tasks={optimistic}
          selectedId={effectiveSelectedId}
          selectedProductId={activeProductId}
          onSelect={selectProject}
          onSelectProduct={selectProduct}
          onNew={() => setProjectModal({ mode: "new" })}
          onNewProduct={() => setProductModal("new")}
          onEditProduct={(product) => setProductModal(product)}
        />

        <div className={styles.main}>
          {project ? (
            <>
              <div className={styles.projectHeader}>
                <div className={styles.projectTitleRow}>
                  <div className={styles.projectIdentity}>
                    <p className={styles.productName}>{selectedProduct?.name}</p>
                    <h2>{project.name}</h2>
                    <div className={styles.projectMeta}>
                      <span>{project.status}</span>
                      {milestone && <span>{milestone.priority} priority</span>}
                    </div>
                  </div>
                  <button type="button" className={styles.settingsButton} aria-label="Project settings" onClick={() => setProjectModal({ mode: "edit", project })}>
                    <Settings size={16} /> <span>Project settings</span>
                  </button>
                </div>
              </div>

              <nav className={styles.views} aria-label="Project views">
                {views.map(({ id, label }) => (
                  <button key={id} type="button" aria-current={view === id ? "true" : undefined} onClick={() => setView(id)}>
                    {label}
                  </button>
                ))}
              </nav>

              {error && taskModal.mode === "closed" && <p className={styles.error} role="alert">{error}</p>}
              {projectError && projectModal.mode === "closed" && !productModal && <p className={styles.error} role="alert">{projectError}</p>}

              <div className={styles.workArea} hidden={view !== "tasks"}>
                <TaskList
                  key={project.id}
                  tasks={projectTasks}
                  selectedTaskId={viewedTask?.id}
                  pending={pending}
                  onNew={() => { setError(null); setTaskModal({ mode: "new" }); }}
                  onView={openTask}
                  onToggle={(task) => setStatus(task, task.status === "completed" ? "todo" : "completed")}
                />
                <aside className={styles.inspector} data-task-open={Boolean(viewedTask)} aria-label={viewedTask ? "Selected task" : "Project brief"}>
                  {viewedTask ? (
                    <TaskDetails
                      ref={taskDetails}
                      task={viewedTask}
                      pending={pending}
                      onClose={closeTaskDetails}
                      onStatus={(status) => setStatus(viewedTask, status)}
                      onEdit={() => { setError(null); setTaskModal({ mode: "edit", task: viewedTask }); }}
                      onDelete={() => removeTask(viewedTask)}
                    />
                  ) : (
                    <>
                      <h3 className={styles.inspectorHeading}>Project brief</h3>
                      <section className={styles.briefSection} aria-label="Project progress">
                        <p className={styles.completion}>{stats.completed} of {stats.total} tasks complete</p>
                        <progress className={styles.progress} max={100} value={stats.progress} aria-label="Task completion" />
                      </section>
                      <section className={styles.briefSection} aria-label="Project information">
                        <dl className={styles.metadata}>
                          {goalTitle && !goalDuplicatesProject && <div><dt>Goal</dt><dd>{goalTitle}</dd></div>}
                          {milestone?.summary && <div><dt>Milestone</dt><dd>{milestone.summary}</dd></div>}
                          {project.repo && <div><dt>Repository</dt><dd>{project.repo.replace(/^https?:\/\/github\.com\//i, "")}</dd></div>}
                          {project.domain && <div><dt>Domain</dt><dd>{project.domain}</dd></div>}
                        </dl>
                        {!goalTitle && <button type="button" className={styles.textButton} onClick={() => setProjectModal({ mode: "edit", project })}>Set current goal</button>}
                      </section>
                      {selectedHealth && <HealthSummary health={selectedHealth} />}
                    </>
                  )}
                </aside>
              </div>
              <div className={styles.secondaryView} hidden={view !== "calendar"}>
                <TaskCalendar key={project.id} tasks={optimistic} appointments={appointments} projects={projects} projectId={project.id} onAdd={(date) => setTaskModal({ mode: "new", date })} />
              </div>
              <div className={styles.secondaryView} hidden={view !== "notes"}>
                <MeetingNotes key={project.id} projectId={project.id} />
              </div>
              <div className={styles.secondaryView} hidden={view !== "services"}>
                <div className={styles.services}>
                  <ServiceGuide key={project.id} product={selectedProduct} projects={projectsForProduct} />
                  <DeploymentPanel product={selectedProduct} status={selectedDeployment} />
                  <SupabasePanel product={selectedProduct} status={selectedSupabase} />
                  <DomainPanel domains={selectedDomains} projectId={project.id} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={styles.emptyProject}>
                <h2>{selectedProduct ? `${selectedProduct.name} has no projects yet` : "No products yet"}</h2>
                <p>{selectedProduct ? "Create a project to begin adding tasks." : "Create a product to organize your projects."}</p>
                <button type="button" className={styles.primaryButton} onClick={() => selectedProduct ? setProjectModal({ mode: "new" }) : setProductModal("new")}>
                  <Plus size={16} /> {selectedProduct ? "Create project" : "Create product"}
                </button>
              </div>
              {selectedProduct && <div className={styles.secondaryView}><ServiceGuide product={selectedProduct} projects={projectsForProduct} /></div>}
            </>
          )}
        </div>
      </div>

      <div className={styles.dialogs}>
        <TaskForm
          open={taskModal.mode === "new" || taskModal.mode === "edit"}
          initial={taskModal.mode === "edit" ? taskModal.task : null}
          initialDate={taskModal.mode === "new" ? taskModal.date : undefined}
          milestoneTitle={taskModal.mode === "edit" ? projects.find((p) => p.id === taskModal.task.projectId)?.name : goalDuplicatesProject ? project?.name : milestone ? `${project?.name} — ${milestone.title}` : project?.name}
          pending={pending}
          error={error}
          onSubmit={submitTask}
          onClose={close}
        />
        <ProjectForm
          open={projectModal.mode !== "closed"}
          initial={projectModal.mode === "edit" ? projectModal.project : null}
          productId={activeProductId}
          pending={pending}
          error={projectError}
          onSubmit={submitProject}
          onDelete={projectModal.mode === "edit" ? removeProject : undefined}
          onClose={() => {
            setProjectModal({ mode: "closed" });
            setProjectError(null);
          }}
        />
        <ProductForm
          open={productModal !== null}
          initial={productModal && productModal !== "new" ? productModal : null}
          pending={pending}
          error={projectError}
          onSubmit={submitProduct}
          onClose={() => { setProductModal(null); setProjectError(null); }}
        />
      </div>
    </div>
  );
}

function sameLabel(a: string | undefined, b: string | undefined) {
  return Boolean(a?.trim() && b?.trim() && a.trim().localeCompare(b.trim(), undefined, { sensitivity: "accent" }) === 0);
}

function ProjectIcon({ project }: { project: Project }) {
  const Icon = projectIcons[project.icon] ?? Folder;
  return <Icon />;
}

function ProjectSwitcher({
  products,
  projects,
  tasks,
  selectedId,
  selectedProductId,
  onSelect,
  onSelectProduct,
  onNew,
  onNewProduct,
  onEditProduct,
}: {
  products: Product[];
  projects: Project[];
  tasks: Task[];
  selectedId: string;
  selectedProductId: string;
  onSelect: (id: string) => void;
  onSelectProduct: (id: string) => void;
  onNew: () => void;
  onNewProduct: () => void;
  onEditProduct: (product: Product) => void;
}) {
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  return (
    <nav className={styles.sidebar} aria-label="Products and projects">
      <div className={styles.railHeading}>
        <h2>Products</h2>
        <button type="button" className={styles.railAction} onClick={onNewProduct} aria-label="Create product" title="Create product"><Plus size={17} /></button>
      </div>
      <ul className={styles.products}>
        {products.map((product) => {
          const active = product.id === selectedProductId;
          return (
            <li key={product.id} className={styles.productItem} data-active={active}>
              <button type="button" className={styles.productButton} aria-current={active ? "true" : undefined} onClick={() => onSelectProduct(product.id)}>
                <span>{product.name}</span>
              </button>
              {active && <button type="button" className={styles.railAction} aria-label={`Edit ${product.name} settings`} title="Product settings" onClick={() => onEditProduct(product)}><Settings size={15} /></button>}
            </li>
          );
        })}
      </ul>
      {selectedProduct && (
        <div className={styles.projects}>
          <div className={styles.railHeading}>
            <h3>Projects</h3>
            <button type="button" className={styles.railAction} onClick={onNew} aria-label="Create project" title="Create project"><Plus size={17} /></button>
          </div>
          <ul>
            {projects.map((project) => {
              const active = project.id === selectedId;
              const open = tasks.filter((task) => task.projectId === project.id && task.status !== "completed").length;
              return (
                <li key={project.id}>
                  <button type="button" className={styles.projectButton} aria-current={active ? "true" : undefined} onClick={() => onSelect(project.id)}>
                    <ProjectIcon project={project} />
                    <span>{project.name}</span>
                    <span className={styles.openCount} aria-label={`${open} open tasks`}>{open}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </nav>
  );
}

function taskTitleId(task: Task) {
  return `workspace-task-${encodeURIComponent(task.id)}`;
}

function TaskList({
  tasks,
  selectedTaskId,
  pending,
  onView,
  onToggle,
  onNew,
}: {
  tasks: Task[];
  selectedTaskId?: string;
  pending: boolean;
  onView: (task: Task) => void;
  onToggle: (task: Task) => void;
  onNew: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase();
  const matches = tasks.filter((task) => task.title.toLocaleLowerCase().includes(term));
  const groups = [
    { id: "open", label: "Open", tasks: matches.filter((task) => task.status !== "completed") },
    { id: "completed", label: "Completed", tasks: matches.filter((task) => task.status === "completed") },
  ].filter((group) => filter === "all" || filter === group.id);
  const hasMatches = groups.some((group) => group.tasks.length > 0);

  return (
    <section className={styles.taskList} aria-label="Project tasks">
      <div className={styles.taskBar}>
        <h3>Tasks</h3>
        <button type="button" className={styles.primaryButton} onClick={onNew}><Plus size={17} /> Add task</button>
      </div>
      <div className={styles.filters}>
        <label className={styles.search}>
          <Search size={16} />
          <input id="workspace-task-search" type="search" aria-label="Search tasks" placeholder="Search tasks…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className={styles.filter}>
          <select aria-label="Filter tasks by status" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All tasks</option>
            <option value="open">Open tasks</option>
            <option value="completed">Completed tasks</option>
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      {hasMatches ? (
        <div className={styles.taskGroups}>
          <div className={styles.columns} aria-hidden="true"><span>Task name</span><span>Scheduled</span></div>
          {groups.filter((group) => group.tasks.length > 0).map((group) => (
            <section key={group.id} className={styles.taskGroup} aria-label={`${group.label} tasks`}>
              <h4>{group.label} <span>{group.tasks.length}</span></h4>
              <ul>
                {group.tasks.map((task) => {
                  const done = task.status === "completed";
                  const inProgress = task.status === "in_progress";
                  return (
                    <li key={task.id} className={styles.taskRow} data-selected={task.id === selectedTaskId}>
                      <button type="button" className={styles.taskToggle} data-status={task.status} disabled={pending}
                        aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`} onClick={() => onToggle(task)}>
                        {done ? <Check size={13} /> : inProgress ? <CircleDot size={13} /> : null}
                      </button>
                      <button id={taskTitleId(task)} type="button" className={styles.taskTitle} aria-expanded={task.id === selectedTaskId}
                        aria-controls={task.id === selectedTaskId ? "workspace-task-detail" : undefined}
                        disabled={task.id.startsWith("optimistic-")}
                        onClick={() => onView(task)}>
                        <span>{task.title}</span>
                        {inProgress && <small>In progress</small>}
                        {task.source?.label && <small>{task.source.label}</small>}
                      </button>
                      <span className={styles.taskDate}><TaskSchedule task={task} /></span>
                      <ChevronRight size={15} className={styles.rowArrow} aria-hidden="true" />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className={styles.emptyTasks}>
          <p>{tasks.length === 0 ? "No tasks for this project yet." : "No tasks match your filters."}</p>
          {tasks.length > 0 && <button type="button" className={styles.textButton} onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}
        </div>
      )}
    </section>
  );
}
