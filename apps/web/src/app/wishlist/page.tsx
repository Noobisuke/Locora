"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import ProductCard from "@/components/ProductCard";
import { useToast } from "@/components/Toast";

export default function WishlistPage() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const load = () => api<{ products: Product[] }>("/wishlist").then((r) => { setItems(r.products); setError(""); }).catch((e) => setError(e.message));
  useEffect(() => { if (user) load(); }, [user]);
  async function remove(p: Product) {
    try {
      await api(`/wishlist/${p.id}`, { method: "DELETE" });
      toast.info(`${p.name} removed from wishlist`);
      load();
    } catch (e) { const m = (e as Error).message; setError(m); toast.error(m); }
  }
  if (!ready) return <div className="container empty">Loading…</div>;
  if (!user) return <div className="container empty">Please <Link href="/login?next=/wishlist"><u>log in</u></Link> to see your wishlist.</div>;
  return (
    <div className="container" style={{ padding: "28px 16px 48px" }}>
      <div className="section-head"><div><h1 style={{ margin: 0 }}>My wishlist</h1><p className="sub">Products you saved for later</p></div></div>
      {error && <div className="error">{error}</div>}
      {!items && !error && <div className="grid">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>}
      {items?.length === 0 && <div className="empty">Your wishlist is empty. <Link href="/products" className="btn sm" style={{ marginLeft: 8 }}>Start shopping</Link></div>}
      {items && items.length > 0 && (
        <div className="grid">
          {items.map((p) => (
            <div key={p.id} className="stack" style={{ gap: 8 }}>
              <ProductCard p={p} />
              <button className="btn sm ghost" onClick={() => remove(p)}>Remove from wishlist</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
