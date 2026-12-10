import type { Metadata } from "next";
import { activeSource } from "@/lib/data/source";
import { Suspense } from "react";
import { FocusBoard } from "@/components/focus/focus-board";
import {
  getProjects,
  getProducts,
  getMilestones,
  getTasks,
  getProjectHealth,
  getDomains,
  getVercelStatuses,
  getSupabaseStatuses,
} from "@/lib/data";

export const metadata: Metadata = { title: "Products" };

// Tasks and notes are edited here — render per request so changes reflect immediately.
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [products, projects, milestones, tasks, appointments, health, domains, vercel, supabase] = await Promise.all([
    getProducts(),
    getProjects(),
    getMilestones(),
    getTasks(),
    activeSource().appointments(),
    getProjectHealth(),
    getDomains(),
    getVercelStatuses(),
    getSupabaseStatuses(),
  ]);

  return (
    <Suspense fallback={<div className="text-sm text-muted">Loading projects…</div>}>
      <FocusBoard
        products={products}
        projects={projects}
        milestones={milestones}
        tasks={tasks}
        appointments={appointments}
        health={health}
        domains={domains}
        vercel={vercel}
        supabase={supabase}
      />
    </Suspense>
  );
}
