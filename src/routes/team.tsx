import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell, Avatar } from "@/components/AppShell";
import { TEAM, useStore } from "@/lib/store";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team · TaskFlow" },
      { name: "description", content: "Workload, completion and progress per team member." },
    ],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { tasks } = useStore();

  const rows = useMemo(() => TEAM.map((u) => {
    const mine = tasks.filter((t) => t.assigneeId === u.id);
    const done = mine.filter((t) => t.status === "done").length;
    const active = mine.filter((t) => t.status === "in_progress").length;
    const avg = mine.length ? Math.round(mine.reduce((a, t) => a + t.progress, 0) / mine.length) : 0;
    return { user: u, total: mine.length, done, active, avg, recent: mine.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3) };
  }), [tasks]);

  return (
    <AppShell title="Team" subtitle="Workload & velocity">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map(({ user, total, done, active, avg, recent }) => (
          <article key={user.id} className="glass rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-full grid place-items-center text-sm font-semibold text-background"
                style={{ background: user.color }}>{user.initials}</div>
              <div>
                <div className="font-display font-semibold">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.role}</div>
              </div>
              <div className="ml-auto text-right">
                <div className="text-xs text-muted-foreground">Avg progress</div>
                <div className="text-2xl font-display font-semibold">{avg}%</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini label="Total" value={total} />
              <Mini label="Active" value={active} accent="warning" />
              <Mini label="Done" value={done} accent="success" />
            </div>

            <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
              <div className="h-full" style={{ width: `${avg}%`, background: user.color }} />
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Recent activity</div>
              <ul className="flex flex-col gap-1.5">
                {recent.length === 0 && <li className="text-xs text-muted-foreground">No tasks yet.</li>}
                {recent.map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-sm">
                    <span className="truncate mr-2">{t.title}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{t.progress}% · {t.status.replace("_", " ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}

function Mini({ label, value, accent }: { label: string; value: number; accent?: "success" | "warning" }) {
  const color = accent === "success" ? "text-success" : accent === "warning" ? "text-warning" : "text-foreground";
  return (
    <div className="rounded-lg bg-surface-2/60 border border-border p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-lg font-display font-semibold ${color}`}>{value}</div>
    </div>
  );
}

// Keep Avatar import referenced for tree-shake safety
void Avatar;
