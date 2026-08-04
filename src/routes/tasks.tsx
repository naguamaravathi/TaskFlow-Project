import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell, Avatar } from "@/components/AppShell";
import { getSession, isManager } from "@/lib/auth";
import { DEMO_USERS } from "@/lib/auth";
import { TEAM, store, useStore, userById, type Priority, type Status } from "@/lib/store";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "My Tasks · TaskFlow" },
      { name: "description", content: "Update task status and completion percentage." },
    ],
  }),
  component: TasksPage,
});

// Map login username → team user id
const USERNAME_TO_USERID: Record<string, string> = {
  alice: "u1", bob: "u2", carol: "u3", diego: "u4",
};

function TasksPage() {
  const { tasks, projects } = useStore();
  const session = typeof window !== "undefined" ? getSession() : null;
  const myId = session ? USERNAME_TO_USERID[session.username] : null;

  const manager = isManager(session);
  const [scope, setScope] = useState<"mine" | "all">(manager ? "all" : "mine");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");

  // Unified create-task composer: project → title → member → priority
  const [npProject, setNpProject] = useState<string>(projects[0]?.id ?? "");
  const [npTitle, setNpTitle] = useState("");
  const [npAssignee, setNpAssignee] = useState<string>(myId ?? TEAM[0].id);
  const [npPriority, setNpPriority] = useState<Priority>("medium");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!npTitle.trim() || !npProject) return;
    store.addTask({ title: npTitle, assigneeId: npAssignee, priority: npPriority, projectId: npProject });
    setNpTitle("");
  }

  const filtered = useMemo(() => {
    let list = tasks.slice();
    if (scope === "mine" && myId) list = list.filter((t) => t.assigneeId === myId);
    if (statusFilter !== "all") list = list.filter((t) => t.status === statusFilter);
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [tasks, scope, myId, statusFilter]);

  const stats = useMemo(() => {
    const done = filtered.filter((t) => t.status === "done").length;
    const avg = filtered.length ? Math.round(filtered.reduce((a, t) => a + t.progress, 0) / filtered.length) : 0;
    return { count: filtered.length, done, avg };
  }, [filtered]);

  const myName = session?.name ?? "Visitor";

  return (
    <AppShell title={scope === "mine" ? `Hi, ${myName.split(" ")[0]}` : "All Tasks"} subtitle="Update progress · mark complete">
      {manager ? (
        <form onSubmit={handleCreate} className="glass rounded-xl p-4 flex flex-col gap-3 hover-lift animate-slide-up">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Create task</div>
              <div className="font-display text-lg font-semibold">Project → Task → Member</div>
            </div>
            <span className="text-[10px] uppercase tracking-wider px-2 py-1 rounded-full bg-accent/15 text-accent border border-accent/30">
              Manager workflow
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <select value={npProject} onChange={(e) => setNpProject(e.target.value)}
              className="md:col-span-3 bg-surface-2 border border-border rounded-md px-3 py-2 text-sm">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input value={npTitle} onChange={(e) => setNpTitle(e.target.value)} placeholder="Task title…"
              className="md:col-span-4 bg-surface-2 border border-border rounded-md px-3 py-2 text-sm placeholder:text-muted-foreground" />
            <select value={npAssignee} onChange={(e) => setNpAssignee(e.target.value)}
              className="md:col-span-3 bg-surface-2 border border-border rounded-md px-3 py-2 text-sm">
              {TEAM.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <select value={npPriority} onChange={(e) => setNpPriority(e.target.value as Priority)}
              className="md:col-span-1 bg-surface-2 border border-border rounded-md px-2 py-2 text-sm">
              <option value="low">Low</option><option value="medium">Med</option><option value="high">High</option>
            </select>
            <button type="submit"
              className="md:col-span-1 btn-glow bg-primary text-primary-foreground font-medium text-sm rounded-md px-3 py-2">
              Add
            </button>
          </div>
        </form>
      ) : (
        <div className="glass rounded-xl p-4 hover-lift animate-slide-up text-sm text-muted-foreground">
          <span className="text-foreground font-medium">Team member view.</span> You can update progress and status on tasks assigned to you. Ask a manager to create or reassign tasks.
        </div>
      )}

      <div className="glass rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 hover-lift">
        <div className="flex gap-1">
          <button onClick={() => setScope("mine")} disabled={!myId}
            className={`text-xs px-3 py-1.5 rounded-md border ${scope === "mine" ? "border-primary/50 bg-surface-2" : "border-border"} disabled:opacity-40`}>
            My tasks
          </button>
          {manager && (
            <button onClick={() => setScope("all")}
              className={`text-xs px-3 py-1.5 rounded-md border ${scope === "all" ? "border-primary/50 bg-surface-2" : "border-border"}`}>
              All tasks
            </button>
          )}
        </div>
        <div className="flex gap-1">
          {(["all", "todo", "in_progress", "done"] as const).map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`text-xs px-3 py-1.5 rounded-md border capitalize ${statusFilter === s ? "border-primary/50 bg-surface-2" : "border-border"}`}>
              {s === "all" ? "All" : s.replace("_", " ")}
            </button>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">
          <span className="text-foreground font-medium">{stats.count}</span> tasks ·
          <span className="text-success font-medium ml-1">{stats.done}</span> done ·
          avg <span className="text-foreground font-medium">{stats.avg}%</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 stagger">
        {filtered.map((t) => {
          const u = userById(t.assigneeId);
          const proj = projects.find((p) => p.id === t.projectId);
          const pri =
            t.priority === "high" ? "bg-destructive/15 text-destructive border-destructive/30" :
            t.priority === "medium" ? "bg-warning/15 text-warning border-warning/30" :
            "bg-info/15 text-info border-info/30";
          const isMine = myId && t.assigneeId === myId;
          return (
            <article key={t.id} className="glass rounded-xl p-4 flex flex-col gap-3 hover-lift">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${pri}`}>{t.priority}</span>
                    <span className="text-xs text-muted-foreground">{proj?.name ?? "—"}</span>
                    {isMine && <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/30">Yours</span>}
                  </div>
                  <h3 className="text-base font-medium mt-1">{t.title}</h3>
                  {t.desc && <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {u && <><Avatar name={u.name} color={u.color} initials={u.initials} /><span className="text-xs text-muted-foreground">{u.name}</span></>}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                  <span>Progress</span>
                  <span className="text-foreground font-medium">{t.progress}%</span>
                </div>
                <div className="relative h-2 rounded-full bg-surface-2 overflow-hidden">
                  <div className="absolute inset-y-0 left-0 transition-all duration-300"
                    style={{ width: `${t.progress}%`, background: "linear-gradient(90deg, var(--primary), var(--accent))" }} />
                  <input
                    type="range" min={0} max={100} step={5} value={t.progress}
                    onChange={(e) => store.updateTask(t.id, { progress: Number(e.target.value) })}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Progress"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center justify-between">
                <div className="flex gap-1">
                  {(["todo", "in_progress", "done"] as Status[]).map((s) => (
                    <button key={s} onClick={() => store.updateTask(t.id, { status: s })}
                      className={`text-xs px-2.5 py-1 rounded-md border capitalize ${t.status === s ? "border-primary/50 bg-surface-2 text-foreground" : "border-border text-muted-foreground"}`}>
                      {s.replace("_", " ")}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 items-center">
                  {t.status !== "done" && (
                    <button onClick={() => store.updateTask(t.id, { progress: 100 })}
                      className="text-xs px-3 py-1.5 rounded-md bg-success/15 text-success border border-success/30 hover:bg-success/25 transition">
                      Mark complete
                    </button>
                  )}
                  {manager && (
                    <button onClick={() => { if (confirm("Delete this task?")) store.deleteTask(t.id); }}
                      className="text-xs px-3 py-1.5 rounded-md border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass rounded-xl p-10 text-center text-sm text-muted-foreground">
            No tasks here. Head to the <a className="text-primary hover:underline" href="/board">Kanban Board</a> to add one.
          </div>
        )}
      </div>
    </AppShell>
  );
}

// Avoid tree-shake of imports used only for types
void TEAM; void DEMO_USERS;
