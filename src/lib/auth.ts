// Lightweight client-side mock auth for the TaskFlow showcase.
const KEY = "taskflow.session";

export type Role = "manager" | "member";
export type Session = { username: string; name: string; role: Role; loggedAt: number };

// Demo accounts — managers have elevated permissions.
export const DEMO_USERS: Record<string, { password: string; name: string; role: Role }> = {
  morgan: { password: "manager", name: "Morgan Lee", role: "manager" },
  alice:  { password: "demo",    name: "Alice Chen", role: "manager" },
  bob:    { password: "demo",    name: "Bob Rivera", role: "member" },
  carol:  { password: "demo",    name: "Carol Diaz", role: "member" },
  diego:  { password: "demo",    name: "Diego Park", role: "member" },
};

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function signIn(username: string, password: string): Session {
  const u = DEMO_USERS[username.toLowerCase().trim()];
  if (!u || u.password !== password) throw new Error("Invalid username or password");
  const s: Session = { username: username.toLowerCase().trim(), name: u.name, role: u.role, loggedAt: Date.now() };
  window.localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

export function signOut() {
  window.localStorage.removeItem(KEY);
}

export function isManager(s: Session | null): boolean {
  return !!s && s.role === "manager";
}
