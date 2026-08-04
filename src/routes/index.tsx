import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { TEAM, useStore, type Status } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview · TaskFlow" },
      { name: "description", content: "Team-wide analytics and project health for TaskFlow." },
    ],
  }),
  component: OverviewPage,
});

const tooltipStyle: React.CSSProperties = {
  background: "#111623",
  border: "1px solid #1f2742",
  borderRadius: 10,
  fontSize: 12,
  color: "#eaf2ff",
};

const CHART = {
  cyan: "#22d3ee",
  pink: "#ec4899",
  orange: "#fb923c",
  green: "#34d399",
  grid: "#1f2742",
  axis: "#8a96b3",
};

function OverviewPage() {
  const { tasks, projects } = useStore();

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.status === "done").length;
    const active = tasks.filter((t) => t.status === "in_progress").length;
    const avg = tasks.length ? Math.round(tasks.reduce((a, t) => a + t.progress, 0) / tasks.length) : 0;
    const high = tasks.filter((t) => t.priority === "high" && t.status !== "done").length;
    return { total: tasks.length, done, active, avg, high };
  }, [tasks]);

  const statusData = useMemo(() => {
    const c: Record<Status, number> = { todo: 0, in_progress: 0, done: 0 };
    tasks.forEach((t) => { c[t.status]++; });
    return [
      { name: "Backlog", value: c.todo, fill: "#22d3ee" },
      { name: "In Progress", value: c.in_progress, fill: "#fb923c" },
      { name: "Done", value: c.done, fill: "#34d399" },
    ];
  }, [tasks]);

  const teamData = useMemo(() => TEAM.map((u) => {
    const mine = tasks.filter((t) => t.assigneeId === u.id);
    return {
      name: u.name.split(" ")[0],
      Done: mine.filter((t) => t.status === "done").length,
      Active: mine.filter((t) => t.status === "in_progress").length,
      Backlog: mine.filter((t) => t.status === "todo").length,
    };
  }), [tasks]);

  const projectData = useMemo(() => projects.map((p) => {
    const mine = tasks.filter((t) => t.projectId === p.id);
    const pct = mine.length ? Math.round(mine.reduce((a, t) => a + t.progress, 0) / mine.length) : 0;
    return { name: p.name.length > 18 ? p.name.slice(0, 16) + "…" : p.name, Progress: pct };
  }), [projects, tasks]);

  const burndown = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "done").length;
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days.map((d, i) => ({
      day: d,
      Ideal: Math.max(0, +(total - (total / 6) * i).toFixed(1)),
      Remaining: Math.max(0, total - Math.round(((done + 1) / 7) * (i + 1))),
    }));
  }, [tasks]);

  return (
    <AppShell title="Team Overview" subtitle="Live workspace analytics">
      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 stagger">
        <Stat label="Total tasks" value={stats.total} />
        <Stat label="Active" value={stats.active} accent="warning" />
        <Stat label="Completed" value={stats.done} accent="success" />
        <Stat label="Avg progress" value={`${stats.avg}%`} />
        <Stat label="High priority" value={stats.high} accent="warning" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger">
        <ChartCard title="Status distribution" subtitle="All tasks by column">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                {statusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Team workload" subtitle="Tasks per member by status">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={teamData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2742" />
              <XAxis dataKey="name" stroke="#8a96b3" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#8a96b3" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Backlog" stackId="a" fill="#22d3ee" />
              <Bar dataKey="Active" stackId="a" fill="#fb923c" />
              <Bar dataKey="Done" stackId="a" fill="#34d399" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Project progress" subtitle="Average completion across projects">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={projectData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2742" />
              <XAxis type="number" domain={[0, 100]} stroke="#8a96b3" fontSize={12} />
              <YAxis type="category" dataKey="name" stroke="#8a96b3" fontSize={12} width={120} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
              <Bar dataKey="Progress" fill="#ec4899" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Sprint burndown" subtitle="Remaining vs ideal (7-day)">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={burndown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2742" />
              <XAxis dataKey="day" stroke="#8a96b3" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#8a96b3" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Ideal" stroke="rgba(138,150,179,0.4)" strokeDasharray="4 4" dot={false} />
              <Line type="monotone" dataKey="Remaining" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>
    </AppShell>
  );
}

function Stat({ label, value, accent }: { label: string; value: number | string; accent?: "success" | "warning" }) {
  const color = accent === "success" ? "text-success" : accent === "warning" ? "text-warning" : "text-foreground";
  return (
    <div className="glass rounded-xl p-4 hover-lift">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-1 text-2xl font-display font-semibold ${color}`}>{value}</div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-xl p-4 hover-lift">
      <div className="mb-3">
        <div className="font-display font-semibold">{title}</div>
        {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}
