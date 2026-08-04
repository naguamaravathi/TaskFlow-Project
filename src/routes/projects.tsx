import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { getSession, isManager } from "@/lib/auth";
import { store, useStore } from "@/lib/store";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects · TaskFlow" },
      { name: "description", content: "All projects with progress and task counts." },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { projects, tasks } = useStore();
  const manager = isManager(typeof window !== "undefined" ? getSession() : null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");

  const rows = useMemo(() => projects.map((p) => {
    const mine = tasks.filter((t) => t.projectId === p.id);
    const done = mine.filter((t) => t.status === "done").length;
    const avg = mine.length ? Math.round(mine.reduce((a, t) => a + t.progress, 0) / mine.length) : 0;
    return { project: p, total: mine.length, done, avg };
  }), [projects, tasks]);

  function addProject(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    store.addProject(name, tagline || "New project");
    setName(""); setTagline("");
  }

  return (
    <AppShell title="Projects" subtitle="Roadmap & delivery">
      {manager ? (
        <form onSubmit={addProject} className="glass rounded-xl p-3 flex flex-wrap items-center gap-2 hover-lift animate-slide-up">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name"
            className="flex-1 min-w-[180px] bg-transparent outline-none px-3 py-2 text-sm placeholder:text-muted-foreground" />
          <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Tagline (optional)"
            className="flex-1 min-w-[180px] bg-surface-2 border border-border rounded-md px-3 py-2 text-sm" />
          <button type="submit" className="btn-glow bg-primary text-primary-foreground font-medium text-sm rounded-md px-4 py-2">
            New project
          </button>
        </form>
      ) : (
        <div className="glass rounded-xl p-3 text-sm text-muted-foreground animate-slide-up">
          Browsing as a team member — only managers can create or delete projects.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
        {rows.map(({ project, total, done, avg }) => (
          <article key={project.id} className="glass rounded-xl p-5 flex flex-col gap-3 hover-lift">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">{project.tagline}</div>
                <h3 className="font-display text-xl font-semibold mt-1">{project.name}</h3>
              </div>
              {manager && (
                <button
                  onClick={() => { if (confirm(`Delete "${project.name}" and its ${total} tasks?`)) store.deleteProject(project.id); }}
                  className="text-xs px-2 py-1 rounded hover:bg-surface text-muted-foreground hover:text-destructive border border-transparent hover:border-destructive/30 transition"
                  title="Delete project">
                  🗑
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini label="Tasks" value={total} />
              <Mini label="Done" value={done} accent="success" />
              <Mini label="Avg %" value={`${avg}%`} />
            </div>
            <div>
                <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                <div className="h-full transition-all duration-500"
                  style={{ width: `${avg}%`, background: "linear-gradient(90deg, var(--primary), var(--accent))" }} />
              </div>
              <div className="text-xs text-muted-foreground mt-2">{avg}% complete · {done}/{total} tasks shipped</div>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}

function Mini({ label, value, accent }: { label: string; value: string | number; accent?: "success" }) {
  return (
    <div className="rounded-lg bg-surface-2/60 border border-border p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-lg font-display font-semibold ${accent === "success" ? "text-success" : "text-foreground"}`}>{value}</div>
    </div>
  );
}
