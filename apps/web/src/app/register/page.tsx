"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { saveHint } from "@/lib/verifyHint";
import { useToast } from "@/components/Toast";

function Form() {
  const { register } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false);
  const other = `/login${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`;
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { const sent = await register(name, email, password); saveHint(sent); toast.success("Account created. Check your email for the 6-digit code."); router.push(`/verify?email=${encodeURIComponent(sent.email)}${safeNext !== "/" ? `&next=${encodeURIComponent(safeNext)}` : ""}`); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">
          <Link href="/" className="logo"><span className="logo-mark">L</span>Loc<span>o</span>ra</Link>
          <h1>Create your account</h1>
          <p className="sub">Join Locora and shop from stores around you</p>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <label htmlFor="n">Full name</label>
        <input id="n" autoComplete="name" required minLength={2} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="e">Email</label>
        <input id="e" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="p">Password (min 8 characters)</label>
        <div className="pw-row">
          <input id="p" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="btn ghost" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
        </div>
        <button className="btn block" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <span className="auth-alt">Already have an account? <Link href={other}>Log in</Link></span>
      </form>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="container empty">Loading…</div>}><Form /></Suspense>; }
