"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, ApiError, clearApiCache, TOKEN_KEY } from "./api";
import { useToast } from "@/components/Toast";

type User = { id: string; name: string; email: string; role: string };
export type Pending = { email: string; resendIn?: number; devCode?: string };
type Ctx = {
  user: User | null; ready: boolean; login: (e: string, p: string) => Promise<User>;
  register: (n: string, e: string, p: string) => Promise<Pending>; // signup does NOT log in: the emailed code must be entered first
  verifyEmail: (e: string, code: string) => Promise<void>; resendCode: (e: string) => Promise<{ resendIn?: number; devCode?: string }>;
  logout: () => void; refresh: () => Promise<void>;
};
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

// NOTE: the token is kept in localStorage for MVP simplicity. For production, prefer an httpOnly cookie (see README).
export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) { setReady(true); return; }
    api<{ user: User | null }>("/auth/me", { cache: false }).then((r) => setUser(r.user)).catch((e) => {
      // Only drop the session on a real auth failure; a temporary network error must not log people out.
      if (e instanceof ApiError && e.status === 401) { localStorage.removeItem(TOKEN_KEY); clearApiCache(); }
    }).finally(() => setReady(true));
  }, []);
  const refresh = async () => { try { setUser((await api<{ user: User | null }>("/auth/me", { cache: false })).user); } catch { /* keep current user */ } };
  useEffect(() => {
    const onExpired = () => {
      localStorage.removeItem(TOKEN_KEY);
      clearApiCache();
      setUser(null);
      toast.info("Your session expired. Please log in again.");
    };
    window.addEventListener("locora:unauthorized", onExpired);
    return () => window.removeEventListener("locora:unauthorized", onExpired);
  }, [toast]);
  const save = (r: { token: string; user: User }) => { localStorage.setItem(TOKEN_KEY, r.token); setUser(r.user); return r.user; };
  return (
    <AuthCtx.Provider value={{
      user, ready, refresh,
      login: async (email, password) => save(await api("/auth/login", { method: "POST", body: { email, password } })),
      register: (name, email, password) => api<Pending>("/auth/register", { method: "POST", body: { name, email, password } }),
      verifyEmail: async (email, code) => { save(await api("/auth/verify-email", { method: "POST", body: { email, code } })); },
      resendCode: (email) => api("/auth/resend-code", { method: "POST", body: { email } }),
      logout: () => { localStorage.removeItem(TOKEN_KEY); clearApiCache(); setUser(null); toast.info("Logged out. See you soon!"); },
    }}>{children}</AuthCtx.Provider>
  );
}
