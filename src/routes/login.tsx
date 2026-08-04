import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DEMO_USERS, getSession, signIn } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · TaskFlow" },
      { name: "description", content: "Sign in to TaskFlow to manage your team's projects and tasks." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("alice");
  const [password, setPassword] = useState("demo");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getSession()) navigate({ to: "/" });
  }, [navigate]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      signIn(username, password);
      navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div
        className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #1e3d2b, #142b1e)" }}
      >
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary text-primary-foreground grid place-items-center font-display font-bold text-lg">T</div>
          <div className="font-display text-xl font-semibold text-white">TaskFlow</div>
        </div>
        <div className="relative z-10">
          <h1 className="font-display text-5xl font-semibold text-white leading-tight">
            Ship faster.<br />Together.
          </h1>
          <p className="text-white/70 mt-4 max-w-md">
            A team task management system powered by Python OOP. Sign in to plan
            sprints, track progress, and ship work that matters.
          </p>
        </div>
        <div className="text-xs text-white/50">Built on Python OOP · React · Recharts</div>
        <div className="absolute -bottom-32 -right-32 size-96 rounded-full blur-3xl opacity-30" style={{ background: "#6da86e" }} />
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="size-9 rounded-lg bg-primary text-primary-foreground grid place-items-center font-display font-bold">T</div>
            <div className="font-display text-lg font-semibold">TaskFlow</div>
          </div>

          <h2 className="font-display text-3xl font-semibold">Welcome back</h2>
          <p className="text-sm text-muted-foreground mt-1">Sign in to access your dashboard.</p>

          <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Username</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
                className="bg-surface-2 border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                className="bg-surface-2 border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
            </label>

            {error && (
              <div className="text-sm text-destructive border border-destructive/30 bg-destructive/10 rounded-md px-3 py-2">{error}</div>
            )}

            <button type="submit" className="bg-primary text-primary-foreground font-medium rounded-md px-4 py-2.5 hover:opacity-90 transition">
              Sign in →
            </button>
          </form>

          <div className="mt-8 rounded-lg border border-border bg-surface/50 p-4">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Demo accounts</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(DEMO_USERS).map(([u, info]) => (
                <button key={u} type="button"
                  onClick={() => { setUsername(u); setPassword(info.password); }}
                  className="text-left rounded-md border border-border hover:border-primary/50 px-2 py-1.5 transition">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{info.name}</span>
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
                      info.role === "manager"
                        ? "bg-accent/15 text-accent border-accent/30"
                        : "bg-primary/15 text-primary border-primary/30"
                    }`}>{info.role}</span>
                  </div>
                  <code className="text-muted-foreground">{u} · {info.password}</code>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
