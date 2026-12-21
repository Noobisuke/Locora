"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { readHint, saveHint } from "@/lib/verifyHint";
import { useToast } from "@/components/Toast";

const mask = (e: string) => { const [u, d] = e.split("@"); return `${u.slice(0, 2)}${"*".repeat(Math.max(1, u.length - 2))}@${d}`; };

function Form() {
  const { verifyEmail, resendCode } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const email = (sp.get("email") ?? "").toLowerCase();
  const next = sp.get("next") || "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState(""); const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState<string | undefined>();
  const [left, setLeft] = useState(0); // seconds until "resend" is allowed again

  useEffect(() => {
    const h = readHint(email);
    if (h) { setDevCode(h.devCode); setLeft(Math.max(0, Math.ceil((h.resendAt - Date.now()) / 1000))); }
    input.current?.focus();
  }, [email]);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function submit(c: string) {
    if (busy || c.length !== 6) return;
    setBusy(true); setError(""); setInfo("");
    try { await verifyEmail(email, c); toast.success("Email verified. Welcome to Locora!"); router.replace(safeNext); }
    catch (e) { const m = (e as Error).message; setError(m); setBusy(false); setCode(""); input.current?.focus(); }
  }
  function onChange(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6) submit(digits); // submits by itself once all 6 digits are in
  }
  async function resend() {
    setError(""); setInfo("");
    try {
      const r = await resendCode(email);
      saveHint({ email, devCode: r.devCode, resendIn: r.resendIn });
      setDevCode(r.devCode); setLeft(r.resendIn ?? 60);
      setInfo(r.resendIn ? `Please wait ${r.resendIn}s before asking for another code.` : "A new code has been sent.");
      if (!r.resendIn && !r.devCode) toast.success("A new verification code has been sent.");
    } catch (e) { setError((e as Error).message); }
  }

  if (!email) return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>Verify your email</h1>
        <p className="sub">Start by creating an account.</p>
        <Link className="btn block" href="/register">Create account</Link>
      </div>
    </div>
  );
  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={(e) => { e.preventDefault(); submit(code); }}>
        <div className="auth-brand">
          <span className="pill">✉️ Email verification</span>
          <h1>Check your email</h1>
          <p className="sub">We sent a 6-digit code to <strong>{mask(email)}</strong>. It expires in 10 minutes. Not there? Check your spam folder.</p>
        </div>
        {devCode && <div className="notice warn" role="status">Development mode: no email service is connected, so no email was sent. Your code is <strong>{devCode}</strong>. <button type="button" className="btn link sm" onClick={() => onChange(devCode)}>Use it</button></div>}
        {error && <div className="error" role="alert">{error}</div>}
        {info && <div className="notice ok" role="status">{info}</div>}
        <label htmlFor="code">Verification code</label>
        <input id="code" ref={input} className="code-input" value={code} onChange={(e) => onChange(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" aria-describedby="hint" />
        <button className="btn block" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Verify and continue"}</button>
        <div className="row" id="hint" style={{ justifyContent: "space-between" }}>
          <button type="button" className="btn link sm" disabled={left > 0} onClick={resend}>{left > 0 ? `Resend code in ${left}s` : "Resend code"}</button>
          <Link href="/register" className="muted" style={{ fontSize: ".82rem" }}><u>Use a different email</u></Link>
        </div>
      </form>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="container empty">Loading…</div>}><Form /></Suspense>; }
