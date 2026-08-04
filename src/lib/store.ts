import { useSyncExternalStore } from "react";

export type Status = "todo" | "in_progress" | "done";
export type Priority = "low" | "medium" | "high";
export type User = { id: string; name: string; initials: string; color: string; role: string };
export type Task = {
  id: string;
  title: string;
  desc?: string;
  status: Status;
  priority: Priority;
  assigneeId: string;
  projectId: string;
  progress: number; // 0..100
  updatedAt: number;
};
export type Project = { id: string; name: string; tagline: string };

export const TEAM: User[] = [
  { id: "u1", name: "Alice Chen", initials: "AC", color: "#6dbb7a", role: "Tech Lead" },
  { id: "u2", name: "Bob Rivera", initials: "BR", color: "#d4a24a", role: "Backend Eng" },
  { id: "u3", name: "Carol Diaz", initials: "CD", color: "#5a9e8a", role: "Designer" },
  { id: "u4", name: "Diego Park", initials: "DP", color: "#a0c49d", role: "Frontend Eng" },
];

const seedProjects: Project[] = [
  { id: "p1", name: "Launch TaskFlow v1", tagline: "Public release · sprint 3" },
  { id: "p2", name: "Marketing Site Refresh", tagline: "Q3 brand update" },
  { id: "p3", name: "Internal Tooling", tagline: "Dev productivity" },
];

const seedTasks: Task[] = [
  { id: "t1", projectId: "p1", title: "Design landing page", desc: "Hero, features, pricing", status: "in_progress", priority: "high", assigneeId: "u3", progress: 60, updatedAt: Date.now() },
  { id: "t2", projectId: "p1", title: "Set up CI pipeline", desc: "GitHub Actions + tests", status: "in_progress", priority: "medium", assigneeId: "u2", progress: 40, updatedAt: Date.now() },
  { id: "t3", projectId: "p1", title: "Write README", desc: "Quickstart + Git flow", status: "done", priority: "low", assigneeId: "u1", progress: 100, updatedAt: Date.now() },
  { id: "t4", projectId: "p1", title: "Implement auth", desc: "Login + sessions", status: "todo", priority: "high", assigneeId: "u2", progress: 0, updatedAt: Date.now() },
  { id: "t5", projectId: "p1", title: "Kanban drag & drop", desc: "Reorder across columns", status: "todo", priority: "medium", assigneeId: "u4", progress: 10, updatedAt: Date.now() },
  { id: "t6", projectId: "p1", title: "Add unit tests", desc: "Cover Task + Project", status: "done", priority: "medium", assigneeId: "u1", progress: 100, updatedAt: Date.now() },
  { id: "t7", projectId: "p2", title: "Audit current copy", status: "done", priority: "low", assigneeId: "u3", progress: 100, updatedAt: Date.now() },
  { id: "t8", projectId: "p2", title: "Draft new homepage", status: "in_progress", priority: "high", assigneeId: "u4", progress: 55, updatedAt: Date.now() },
  { id: "t9", projectId: "p2", title: "Shoot team photos", status: "todo", priority: "medium", assigneeId: "u1", progress: 0, updatedAt: Date.now() },
  { id: "ta", projectId: "p3", title: "Migrate to TypeScript", status: "in_progress", priority: "high", assigneeId: "u2", progress: 30, updatedAt: Date.now() },
  { id: "tb", projectId: "p3", title: "Refactor logger", status: "todo", priority: "low", assigneeId: "u4", progress: 0, updatedAt: Date.now() },
];

type State = { projects: Project[]; tasks: Task[] };

const KEY = "taskflow.state.v2";

function load(): State {
  if (typeof window === "undefined") return { projects: seedProjects, tasks: seedTasks };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch { /* ignore */ }
  return { projects: seedProjects, tasks: seedTasks };
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
function emit() { persist(); listeners.forEach((l) => l()); }
function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
function getSnapshot() { return state; }

export function useStore(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// ---------- Mutations (mirror Python TaskFlow facade) ----------
export const store = {
  addTask(input: { title: string; assigneeId: string; priority: Priority; projectId: string; desc?: string }) {
    const t: Task = {
      id: (globalThis.crypto?.randomUUID?.() ?? `t_${Math.random().toString(36).slice(2)}`),
      title: input.title.trim(),
      desc: input.desc?.trim() || undefined,
      status: "todo",
      priority: input.priority,
      assigneeId: input.assigneeId,
      projectId: input.projectId,
      progress: 0,
      updatedAt: Date.now(),
    };
    state = { ...state, tasks: [t, ...state.tasks] };
    emit();
    return t;
  },
  updateTask(id: string, patch: Partial<Task>) {
    state = {
      ...state,
      tasks: state.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch, updatedAt: Date.now() };
        // Keep progress + status in sync
        if (patch.status && patch.progress === undefined) {
          if (patch.status === "done") next.progress = 100;
          else if (patch.status === "todo") next.progress = 0;
          else if (patch.status === "in_progress" && t.progress === 0) next.progress = 10;
        }
        if (patch.progress !== undefined) {
          const p = Math.max(0, Math.min(100, Math.round(patch.progress)));
          next.progress = p;
          next.status = p >= 100 ? "done" : p <= 0 ? "todo" : "in_progress";
        }
        return next;
      }),
    };
    emit();
  },
  deleteTask(id: string) {
    state = { ...state, tasks: state.tasks.filter((t) => t.id !== id) };
    emit();
  },
  addProject(name: string, tagline = "New project") {
    const p: Project = {
      id: (globalThis.crypto?.randomUUID?.() ?? `p_${Math.random().toString(36).slice(2)}`),
      name: name.trim(),
      tagline,
    };
    state = { ...state, projects: [...state.projects, p] };
    emit();
    return p;
  },
  deleteProject(id: string) {
    state = {
      ...state,
      projects: state.projects.filter((p) => p.id !== id),
      tasks: state.tasks.filter((t) => t.projectId !== id),
    };
    emit();
  },
  reset() {
    state = { projects: seedProjects, tasks: seedTasks };
    emit();
  },
};

export function userById(id: string): User | undefined {
  return TEAM.find((u) => u.id === id);
}
export function projectById(state: State, id: string): Project | undefined {
  return state.projects.find((p) => p.id === id);
}
