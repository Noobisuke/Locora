"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Address, Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import ProductCard from "@/components/ProductCard";
import { useToast } from "@/components/Toast";

export default function Account() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]); const [wish, setWish] = useState<Product[]>([]); const [error, setError] = useState("");
  const load = () => {
    api<{ addresses: Address[] }>("/addresses").then((r) => setAddresses(r.addresses)).catch((e) => setError(e.message));
    api<{ products: Product[] }>("/wishlist").then((r) => setWish(r.products)).catch((e) => setError(e.message));
  };
  useEffect(() => { if (user) load(); }, [user]);
  async function deleteAddress(id: string) {
    if (!confirm("Delete address?")) return;
    try { await api(`/addresses/${id}`, { method: "DELETE" }); toast.info("Address deleted"); load(); }
    catch (e) { const m = (e as Error).message; setError(m); toast.error(m); }
  }
  async function removeWish(p: Product) {
    try { await api(`/wishlist/${p.id}`, { method: "DELETE" }); toast.info(`${p.name} removed from wishlist`); load(); }
    catch (e) { const m = (e as Error).message; setError(m); toast.error(m); }
  }
  if (!ready) return <div className="container empty" style={{ marginTop: 32 }}>Loading…</div>;
  if (!user) return <div className="container empty" style={{ marginTop: 32 }}>Please <Link href="/login?next=/account"><u>log in</u></Link>.</div>;
  return (
    <div className="container layout">
      <aside className="panel stack" aria-label="Account navigation">
        <h3 style={{ margin: 0 }}>My account</h3>
        <strong>Overview</strong>
        <Link href="/orders">My orders</Link>
        <Link href="/addresses">Addresses</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/cart">Cart</Link>
        {user.role === "CUSTOMER" && <Link href="/seller/apply">Become a seller</Link>}
      </aside>
      <section className="stack">
        <div className="panel">
          <div className="row" style={{ gap: 14 }}>
            <span className="seller-avatar" style={{ width: 52, height: 52, fontSize: "1.25rem" }}>{user.name.charAt(0).toUpperCase()}</span>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.35rem" }}>{user.name}</h1>
              <div className="muted">{user.email} · <span className="badge">{user.role}</span></div>
            </div>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="section-head" style={{ marginBottom: 0 }}>
          <div><h2 style={{ margin: 0 }}>Saved addresses</h2><p className="sub">{addresses.length} saved</p></div>
          <Link className="section-link" href="/addresses">Manage addresses →</Link>
        </div>
        {addresses.length === 0 && <div className="empty" style={{ padding: "28px 16px" }}>No saved addresses. <Link href="/addresses"><u>Add one now</u></Link>.</div>}
        {addresses.map((a) => <div key={a.id} className="panel row" style={{ justifyContent: "space-between" }}>
          <span><strong>{a.label}</strong>{a.isDefault && <span className="badge ok" style={{ marginLeft: 6 }}>Default</span>}<br /><span className="muted">{a.line1}, {a.city} {a.pincode} · {a.phone}</span></span>
          <button className="btn sm danger" onClick={() => deleteAddress(a.id)}>Delete</button></div>)}
        <div className="section-head" style={{ marginBottom: 0 }}>
          <div><h2 style={{ margin: 0 }}>Wishlist</h2><p className="sub">{wish.length} saved item{wish.length === 1 ? "" : "s"}</p></div>
          <Link className="section-link" href="/wishlist">View wishlist →</Link>
        </div>
        {wish.length === 0 ? <div className="empty" style={{ padding: "28px 16px" }}>Your wishlist is empty.</div> : <div className="grid">{wish.map((p) => <div key={p.id} className="stack" style={{ gap: 8 }}><ProductCard p={p} />
          <button className="btn sm ghost" onClick={() => removeWish(p)}>Remove</button></div>)}</div>}
      </section>
    </div>
  );
}
