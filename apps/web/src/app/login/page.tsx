"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { saveHint } from "@/lib/verifyHint";
import { useToast } from "@/components/Toast";

function Form() {
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false);
  const other = `/register${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`;
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { const u = await login(email, password); toast.success(`Welcome back, ${u.name.split(" ")[0]}!`); router.push(safeNext); }
    catch (err) {
      if (err instanceof ApiError && err.data.code === "EMAIL_NOT_VERIFIED") {
        saveHint({ email: err.data.email ?? email, devCode: err.data.devCode, resendIn: err.data.resendIn });
        router.push(`/verify?email=${encodeURIComponent(err.data.email ?? email)}${safeNext !== "/" ? `&next=${encodeURIComponent(safeNext)}` : ""}`);
        return;
      }
      setError((err as Error).message); setBusy(false);
    }
  }
  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">
          <Link href="/" className="logo"><span className="logo-mark">L</span>Loc<span>o</span>ra</Link>
          <h1>Welcome back</h1>
          <p className="sub">Log in to continue shopping from local stores</p>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <label htmlFor="e">Email</label>
        <input id="e" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="p">Password</label>
        <div className="pw-row">
          <input id="p" type={show ? "text" : "password"} autoComplete="current-password" required placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="btn ghost" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
        </div>
        <button className="btn block" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <span className="auth-alt">New to Locora? <Link href={other}>Create an account</Link></span>
      </form>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="container empty">Loading…</div>}><Form /></Suspense>; }
