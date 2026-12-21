"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, CartData, Product, primeApiCache } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { rupees } from "@/lib/format";
import SafeImage from "@/components/SafeImage";
import Reviews from "@/components/Reviews";
import { useToast } from "@/components/Toast";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [p, setP] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => { api<{ product: Product }>(`/products/${id}`).then((r) => setP(r.product)).catch((e) => setError(e.message)); }, [id]);
  const needLogin = () => { router.push(`/login?next=/products/${id}`); };

  async function addToCart() {
    if (!user) return needLogin();
    if (adding || !p) return;
    setAdding(true);
    try {
      const cart = await api<CartData>("/cart");
      const have = cart.items.find((i) => i.productId === id)?.quantity ?? 0;
      const next = Math.min(have + qty, p.stock);
      const updated = await api<CartData>("/cart/items", { method: "PUT", body: { productId: id, quantity: next } });
      primeApiCache("/cart", updated);
      window.dispatchEvent(new CustomEvent("locora:cart", { detail: updated }));
      toast.success(next === have + qty ? `Added to cart (${next} in cart)` : `Cart updated: only ${next} available`);
    }
    catch (e) { toast.error((e as Error).message); }
    finally { setAdding(false); }
  }
  async function wishlist() {
    if (!user) return needLogin();
    try { await api(`/wishlist/${id}`, { method: "PUT" }); toast.success("Saved to wishlist"); } catch (e) { toast.error((e as Error).message); }
  }

  if (error && !p) return <div className="container empty" style={{ margin: "32px auto" }}>{error} <Link href="/products" className="btn sm" style={{ marginLeft: 8 }}>Browse products</Link></div>;
  if (!p) return <div className="container"><div className="skeleton" style={{ marginTop: 24, minHeight: 360 }} /></div>;
  const out = p.stock <= 0;
  const off = p.originalPricePaise && p.originalPricePaise > p.pricePaise
    ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100) : 0;
  return (<>
    <div className="container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span>
        <Link href="/products">Products</Link><span>/</span>
        <Link href={`/products?category=${p.category.slug}`}>{p.category.name}</Link><span>/</span>
        <span>{p.name}</span>
      </nav>
    </div>
    <div className="container detail">
      <div>
        <div className="gallery-main">
          <div style={{ position: "relative" }}>
            {off > 0 && <span className="discount-tag">{off}% OFF</span>}
            <SafeImage key={img} src={p.images[img]?.url} alt={p.name} priority sizes="(max-width: 860px) 100vw, 520px" />
          </div>
        </div>
        {p.images.length > 1 && <div className="thumbs">{p.images.map((im, i) => (
          <button key={im.id} className={i === img ? "on" : ""} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}><Image src={im.url} alt="" width={70} height={70} sizes="70px" quality={60} /></button>))}</div>}
      </div>
      <div className="info-card">
        <div className="info-meta">
          <span className="pill">📂 {p.category.name}</span>
          <span>🏪 Sold by <strong>{p.store.name}</strong></span>
        </div>
        <h1>{p.name}</h1>
        <div className="price-big">
          <span className="now">{rupees(p.pricePaise)}</span>
          {off > 0 && p.originalPricePaise && <span className="was">{rupees(p.originalPricePaise)}</span>}
          {off > 0 && <span className="save">Save {rupees((p.originalPricePaise ?? 0) - p.pricePaise)}</span>}
        </div>
        <span className={`badge ${out ? "bad" : "ok"}`} style={{ alignSelf: "flex-start" }}>{out ? "Out of stock" : p.stock <= 5 ? `Hurry! Only ${p.stock} left` : "In stock"}</span>
        <p style={{ color: "var(--muted)" }}>{p.description}</p>
        {!out && (
          <div className="buy-row">
            <div className="qty" aria-label="Quantity">
              <button aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <strong>{qty}</strong>
              <button aria-label="Increase quantity" onClick={() => setQty(Math.min(p.stock, qty + 1))}>+</button>
            </div>
            <button className="btn" style={{ flex: "1 1 180px" }} disabled={out || adding} onClick={addToCart}>{adding ? "Adding…" : out ? "Unavailable" : "Add to cart"}</button>
          </div>
        )}
        <div className="buy-row">
          <button className="btn ghost" onClick={wishlist}>♡ Save to wishlist</button>
          {user && <button className="btn link" onClick={() => router.push("/cart")}>View cart →</button>}
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="perks">
          <div className="perk"><span className="ic">🚚</span> Free delivery above ₹499</div>
          <div className="perk"><span className="ic">🔒</span> Secure payments</div>
          <div className="perk"><span className="ic">↩️</span> Easy returns</div>
        </div>
        <div className="seller-box">
          <span className="seller-avatar">{p.store.name.charAt(0).toUpperCase()}</span>
          <div><strong>{p.store.name}</strong><div className="muted" style={{ fontSize: ".8rem" }}>Verified local seller</div></div>
        </div>
      </div>
    </div>
    <div className="container"><Reviews productId={p.id} /></div>
  </>);
}
