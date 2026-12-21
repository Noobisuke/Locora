"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Address } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";

const EMPTY = { label: "Home", line1: "", line2: "", city: "", state: "", pincode: "", phone: "", isDefault: false };

export default function AddressesPage() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const [list, setList] = useState<Address[] | null>(null);
  const [f, setF] = useState({ ...EMPTY });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const load = () => api<{ addresses: Address[] }>("/addresses").then((r) => setList(r.addresses)).catch((e) => setError(e.message));
  useEffect(() => { if (user) load(); }, [user]);
  if (!ready) return <div className="container empty">Loading…</div>;
  if (!user) return <div className="container empty">Please <Link href="/login?next=/addresses"><u>log in</u></Link> to manage addresses.</div>;

  function reset() { setF({ ...EMPTY }); setEditing(null); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const body = { ...f, line2: f.line2 || undefined };
      if (editing) await api(`/addresses/${editing}`, { method: "PUT", body });
      else await api("/addresses", { method: "POST", body });
      toast.success(editing ? "Address updated" : "Address added");
      reset(); load();
    } catch (err) { const m = (err as Error).message; setError(m); toast.error(m); }
    finally { setBusy(false); }
  }
  async function remove(a: Address) {
    if (!confirm("Delete this address?")) return;
    try { await api(`/addresses/${a.id}`, { method: "DELETE" }); toast.info("Address deleted"); load(); }
    catch (e) { const m = (e as Error).message; setError(m); toast.error(m); }
  }
  function startEdit(a: Address) {
    setEditing(a.id);
    setF({ label: a.label, line1: a.line1, line2: a.line2 ?? "", city: a.city, state: a.state, pincode: a.pincode, phone: a.phone, isDefault: a.isDefault });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <div className="container layout">
      <aside className="panel stack" aria-label="Account navigation">
        <h3 style={{ margin: 0 }}>My account</h3>
        <Link href="/account">Overview</Link>
        <Link href="/orders">My orders</Link>
        <Link href="/wishlist">Wishlist</Link>
        <strong>Addresses</strong>
        <Link href="/cart">Cart</Link>
      </aside>
      <section className="stack">
        <h1 style={{ margin: 0 }}>Saved addresses</h1>
        {error && <div className="error" role="alert">{error}</div>}
        <form className="panel stack" onSubmit={save}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{editing ? "Edit address" : "Add a new address"}</h2>
          <div className="row">
            <div className="stack" style={{ flex: "1 1 140px", gap: 6 }}><label htmlFor="label">Label</label>
              <input id="label" required placeholder="Home / Work" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></div>
            <div className="stack" style={{ flex: "2 1 220px", gap: 6 }}><label htmlFor="phone">Phone</label>
              <input id="phone" required placeholder="98765 43210" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          </div>
          <label htmlFor="line1">Address line 1</label>
          <input id="line1" required placeholder="House / flat no., street" value={f.line1} onChange={(e) => setF({ ...f, line1: e.target.value })} />
          <label htmlFor="line2">Address line 2 (optional)</label>
          <input id="line2" placeholder="Area, landmark" value={f.line2} onChange={(e) => setF({ ...f, line2: e.target.value })} />
          <div className="row">
            <div className="stack" style={{ flex: "1 1 150px", gap: 6 }}><label htmlFor="city">City</label>
              <input id="city" required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
            <div className="stack" style={{ flex: "1 1 150px", gap: 6 }}><label htmlFor="state">State</label>
              <input id="state" required value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} /></div>
            <div className="stack" style={{ flex: "1 1 130px", gap: 6 }}><label htmlFor="pin">Pincode</label>
              <input id="pin" required inputMode="numeric" pattern="[1-9][0-9]{5}" title="6-digit Indian pincode" placeholder="400001" value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value })} /></div>
          </div>
          <label className="row" style={{ fontWeight: 500 }}><input type="checkbox" style={{ width: 18, minHeight: 18 }} checked={f.isDefault} onChange={(e) => setF({ ...f, isDefault: e.target.checked })} /> Set as default address</label>
          <div className="row">
            <button className="btn" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add address"}</button>
            {editing && <button type="button" className="btn ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>

        {!list && <div className="skeleton" style={{ minHeight: 90 }} />}
        {list?.length === 0 && <div className="empty">No saved addresses yet. Add your first delivery address above.</div>}
        {list?.map((a) => (
          <div key={a.id} className="panel row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <strong>{a.label}</strong>{a.isDefault && <span className="badge ok" style={{ marginLeft: 8 }}>Default</span>}
              <div className="muted" style={{ marginTop: 4 }}>{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} - {a.pincode}</div>
              <div className="muted">📞 {a.phone}</div>
            </div>
            <div className="cell-actions">
              <button className="btn sm ghost" onClick={() => startEdit(a)}>Edit</button>
              <button className="btn sm danger" onClick={() => remove(a)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
