import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { getSession, signOut, type Session } from "@/lib/auth";

const NAV = [
  { to: "/", label: "Overview", icon: "▦" },
  { to: "/board", label: "Kanban Board", icon: "▤" },
  { to: "/tasks", label: "My Tasks", icon: "✓" },
  { to: "/projects", label: "Projects", icon: "◇" },
  { to: "/team", label: "Team", icon: "♟" },
] as const;

export function AppShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const s = getSession();
    if (!s) navigate({ to: "/login" });
    else setSession(s);
  }, [navigate]);

  if (!session) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground text-sm">Loading…</div>;
  }

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 border-r border-border p-5 glass hidden lg:flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <div className="size-9 rounded-lg bg-primary text-primary-foreground grid place-items-center font-display font-bold">T</div>
          <div>
            <div className="font-display text-lg font-semibold leading-tight">TaskFlow</div>
            <div className="text-xs text-muted-foreground">v1.0 · OOP demo</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 px-2">Workspace</div>
          {NAV.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors border ${
                  active ? "bg-surface-2 border-border ring-glow" : "border-transparent hover:bg-surface"
                }`}
              >
                <span className="text-base opacity-70">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-border pt-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-foreground font-medium">Signed in</span>
            <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
              session.role === "manager"
                ? "bg-accent/15 text-accent border-accent/30"
                : "bg-primary/15 text-primary border-primary/30"
            }`}>{session.role}</span>
          </div>
          <div>{session.name}</div>
          <button
            onClick={() => { signOut(); navigate({ to: "/login" }); }}
            className="mt-3 w-full text-xs px-3 py-1.5 rounded-md border border-border hover:bg-surface-2 transition"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 lg:p-10 flex flex-col gap-6">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary text-primary-foreground grid place-items-center font-display font-bold">T</div>
            <span className="font-display font-semibold">TaskFlow</span>
          </div>
          <button onClick={() => { signOut(); navigate({ to: "/login" }); }} className="text-xs px-3 py-1.5 rounded-md border border-border">
            Sign out
          </button>
        </div>
        <div className="lg:hidden flex gap-2 overflow-x-auto -mx-2 px-2 pb-1">
          {NAV.map((item) => {
            const active = pathname === item.to;
            return (
              <Link key={item.to} to={item.to}
                className={`whitespace-nowrap text-xs px-3 py-1.5 rounded-full border ${active ? "bg-surface-2 border-primary/40" : "border-border"}`}>
                {item.label}
              </Link>
            );
          })}
        </div>

        <header>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">{subtitle ?? "TaskFlow"}</div>
          <h1 className="text-4xl font-display font-semibold mt-1">
            <span className="gradient-text">{title}</span>
          </h1>
        </header>

        {children}
      </main>
    </div>
  );
}

export function Avatar({ name, color, initials, ring = false }: { name: string; color: string; initials: string; ring?: boolean }) {
  return (
    <div
      title={name}
      className={`size-7 rounded-full grid place-items-center text-[11px] font-semibold text-background ${ring ? "ring-2 ring-background" : ""}`}
      style={{ background: color }}
    >
      {initials}
    </div>
  );
}
