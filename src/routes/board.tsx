import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell, Avatar } from "@/components/AppShell";
import { getSession, isManager } from "@/lib/auth";
import { TEAM, store, useStore, userById, type Priority, type Status } from "@/lib/store";

const USERNAME_TO_USERID: Record<string, string> = { alice: "u1", bob: "u2", carol: "u3", diego: "u4" };

export const Route = createFileRoute("/board")({
  head: () => ({
    meta: [
      { title: "Kanban Board · TaskFlow" },
      { name: "description", content: "Drag tasks across Backlog, In Progress, and Done." },
    ],
  }),
  component: BoardPage,
});

const COLUMNS: { id: Status; label: string; hint: string }[] = [
  { id: "todo", label: "Backlog", hint: "Not started" },
  { id: "in_progress", label: "In Progress", hint: "Active work" },
  { id: "done", label: "Done", hint: "Shipped" },
];

function BoardPage() {
  const { tasks, projects } = useStore();
  const session = typeof window !== "undefined" ? getSession() : null;
  const manager = isManager(session);
  const myId = session ? USERNAME_TO_USERID[session.username] ?? null : null;
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? "");
  const [filterUser, setFilterUser] = useState<string | null>(manager ? null : myId);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftAssignee, setDraftAssignee] = useState(TEAM[0].id);
  const [draftPriority, setDraftPriority] = useState<Priority>("medium");

  const active = projects.find((p) => p.id === projectId) ?? projects[0];
  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === active?.id),
    [tasks, active?.id],
  );
  const visible = useMemo(() => {
    let list = filterUser ? projectTasks.filter((t) => t.assigneeId === filterUser) : projectTasks;
    if (!manager && myId) list = list.filter((t) => t.assigneeId === myId);
    return list;
  }, [projectTasks, filterUser, manager, myId]);

  function handleAdd() {
    if (!draftTitle.trim() || !active) return;
    store.addTask({
      title: draftTitle,
      assigneeId: draftAssignee,
      priority: draftPriority,
      projectId: active.id,
    });
    setDraftTitle("");
  }

  return (
    <AppShell title="Kanban Board" subtitle={active?.tagline ?? "Project board"}>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={active?.id ?? ""}
          onChange={(e) => { setProjectId(e.target.value); setFilterUser(manager ? null : myId); }}
          className="bg-surface-2 border border-border rounded-md px-3 py-2 text-sm"
        >
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {manager && (
          <div className="flex gap-1">
            <button
              onClick={() => setFilterUser(null)}
              className={`text-xs px-2 py-1.5 rounded-md border ${!filterUser ? "border-primary/50 bg-surface-2" : "border-border"}`}
            >Everyone</button>
            {TEAM.map((u) => (
              <button key={u.id} onClick={() => setFilterUser(filterUser === u.id ? null : u.id)}
                className={`text-xs px-2 py-1.5 rounded-md border flex items-center gap-1.5 ${filterUser === u.id ? "border-primary/50 bg-surface-2" : "border-border"}`}>
                <Avatar name={u.name} color={u.color} initials={u.initials} />
                <span className="hidden md:inline">{u.name.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {manager ? (
        <div className="glass rounded-xl p-3 flex flex-wrap items-center gap-2 hover-lift animate-slide-up">
          <input
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
            placeholder="Add a task… (Enter to save)"
            className="flex-1 min-w-[200px] bg-transparent outline-none px-3 py-2 text-sm placeholder:text-muted-foreground"
          />
          <select value={draftAssignee} onChange={(e) => setDraftAssignee(e.target.value)} className="bg-surface-2 border border-border rounded-md px-2 py-2 text-sm">
            {TEAM.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <select value={draftPriority} onChange={(e) => setDraftPriority(e.target.value as Priority)} className="bg-surface-2 border border-border rounded-md px-2 py-2 text-sm">
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
          <button onClick={handleAdd} type="button"
            className="btn-glow bg-primary text-primary-foreground font-medium text-sm rounded-md px-4 py-2">
            Add task
          </button>
        </div>
      ) : (
        <div className="glass rounded-xl p-3 text-sm text-muted-foreground animate-slide-up">
          Member view — showing only tasks assigned to you. Drag between columns to update status.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
        {COLUMNS.map((col) => {
          const items = visible.filter((t) => t.status === col.id);
          return (
            <div key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("text/plain");
                if (id) store.updateTask(id, { status: col.id });
              }}
              className="glass rounded-xl p-4 flex flex-col gap-3 min-h-[400px]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-semibold">{col.label}</div>
                  <div className="text-xs text-muted-foreground">{col.hint}</div>
                </div>
                <span className="text-xs rounded-full bg-surface-2 px-2 py-1">{items.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {items.map((t) => {
                  const u = userById(t.assigneeId);
                  const pri =
                    t.priority === "high" ? "bg-destructive/15 text-destructive border-destructive/30" :
                    t.priority === "medium" ? "bg-warning/15 text-warning border-warning/30" :
                    "bg-info/15 text-info border-info/30";
                  return (
                    <div key={t.id} draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                      className="group bg-surface-2/70 border border-border rounded-lg p-3 hover:border-primary/50 transition-colors cursor-grab active:cursor-grabbing">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-medium leading-snug">{t.title}</div>
                        <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${pri}`}>{t.priority}</span>
                      </div>
                      {t.desc && <div className="text-xs text-muted-foreground mt-1">{t.desc}</div>}
                      <div className="mt-2 h-1.5 rounded-full bg-surface overflow-hidden">
                        <div className="h-full bg-primary transition-all" style={{ width: `${t.progress}%` }} />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          {u && <Avatar name={u.name} color={u.color} initials={u.initials} />}
                          <span className="text-xs text-muted-foreground">{t.progress}%</span>
                        </div>
                        <div className="flex gap-1">
                          {t.status !== "todo" && (
                            <button onClick={() => store.updateTask(t.id, { status: t.status === "done" ? "in_progress" : "todo" })}
                              className="text-xs px-2 py-1 rounded hover:bg-surface" title="Move left">←</button>
                          )}
                          {t.status !== "done" && (
                            <button onClick={() => store.updateTask(t.id, { status: t.status === "todo" ? "in_progress" : "done" })}
                              className="text-xs px-2 py-1 rounded hover:bg-surface" title="Move right">→</button>
                          )}
                          {manager && (
                            <button onClick={() => { if (confirm("Delete this task?")) store.deleteTask(t.id); }}
                              className="text-xs px-2 py-1 rounded hover:bg-surface text-muted-foreground hover:text-destructive" title="Delete">🗑</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && (
                  <div className="text-xs text-muted-foreground border border-dashed border-border rounded-lg p-4 text-center">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
