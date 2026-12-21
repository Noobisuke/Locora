"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, prefetchApi, Product } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

const CAT_ICONS: Record<string, string> = {
  grocery: "🥦", fashion: "👗", electronics: "🎧", "home-kitchen": "🍳", beauty: "✨", "books-stationery": "📚",
};

const HERO_TILES = [
  { icon: "🥬", label: "Fresh grocery" },
  { icon: "🎧", label: "Electronics" },
  { icon: "👟", label: "Fashion" },
  { icon: "🍳", label: "Home & kitchen" },
  { icon: "💄", label: "Beauty" },
  { icon: "📚", label: "Books" },
];

type Cat = { id: string; name: string; slug: string };
export type HomeInitial = { cats: Cat[]; products: Product[]; total: number; featured: Product[] } | null;

export default function HomeClient({ initial }: { initial: HomeInitial }) {
  const [cats, setCats] = useState<Cat[]>(initial?.cats ?? []);
  const [products, setProducts] = useState<Product[] | null>(initial?.products ?? null);
  const [featured, setFeatured] = useState<Product[]>(initial?.featured ?? []);
  const [total, setTotal] = useState<number | null>(initial?.total ?? null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (initial) return; // already rendered on the server
    api<{ categories: typeof cats }>("/categories").then((r) => setCats(r.categories)).catch(() => {});
    api<{ products: Product[]; total: number }>("/products?sort=newest&pageSize=12").then((r) => { setProducts(r.products); setTotal(r.total); }).catch((e) => setError(e.message));
    api<{ products: Product[] }>("/products?featured=true&pageSize=8").then((r) => setFeatured(r.products)).catch(() => {});
  }, []);
  return (<>
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="hero-eyebrow">📍 Your neighbourhood marketplace</span>
          <h1>Everything Around You,<br /><em>Your City, Your Store.</em></h1>
          <p className="lead">Shop groceries, fashion, electronics and more from trusted local stores, delivered fast to your doorstep.</p>
          <div className="hero-actions">
            <Link className="btn light" href="/products">Start shopping →</Link>
            <Link className="btn outline" href="/seller/apply">Sell on Locora</Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><b>{total ?? 48}</b><span>Local products</span></div>
            <div className="hero-stat"><b>₹499+</b><span>Free delivery</span></div>
            <div className="hero-stat"><b>100%</b><span>Secure checkout</span></div>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-art-grid">
            {HERO_TILES.map((t) => (
              <div className="hero-tile" key={t.label}><span className="emoji">{t.icon}</span><small>{t.label}</small></div>
            ))}
          </div>
          <div className="hero-bubble"><span className="dot" /> Open now · Delivering today</div>
        </div>
      </div>
    </section>

    <div className="container">
      <div className="trust-strip">
        <div className="trust-item"><span className="ic">🚚</span><div><b>Fast local delivery</b><span>From stores near you</span></div></div>
        <div className="trust-item"><span className="ic">🔒</span><div><b>Secure payments</b><span>UPI, cards &amp; cash on delivery</span></div></div>
        <div className="trust-item"><span className="ic">🏪</span><div><b>Trusted sellers</b><span>Verified local businesses</span></div></div>
        <div className="trust-item"><span className="ic">↩️</span><div><b>Easy returns</b><span>Hassle-free resolution</span></div></div>
      </div>

      {cats.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div><h2>Shop by category</h2><p className="sub">Find what you need from stores around the corner</p></div>
            <Link className="section-link" href="/products" onMouseEnter={() => prefetchApi("/products")} onFocus={() => prefetchApi("/products")}>View all →</Link>
          </div>
          <div className="cat-grid">
            {cats.slice(0, 6).map((c) => (
              <Link key={c.id} className="cat-card" href={`/products?category=${c.slug}`} onMouseEnter={() => prefetchApi(`/products?category=${c.slug}`)} onFocus={() => prefetchApi(`/products?category=${c.slug}`)}>
                <span className="cat-icon">{CAT_ICONS[c.slug] ?? "🛍️"}</span>
                <b>{c.name}</b>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div><h2>Featured picks</h2><p className="sub">Hand-picked deals from local sellers</p></div>
            <Link className="section-link" href="/products?featured=true" onMouseEnter={() => prefetchApi("/products?featured=true")} onFocus={() => prefetchApi("/products?featured=true")}>See all featured →</Link>
          </div>
          <div className="grid">{featured.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}</div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div><h2>Recently added</h2><p className="sub">Fresh arrivals across your city</p></div>
          <Link className="section-link" href="/products" onMouseEnter={() => prefetchApi("/products")} onFocus={() => prefetchApi("/products")}>Browse all products →</Link>
        </div>
        {error && <div className="error">{error}</div>}
        {!products && !error && <div className="grid">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} className="skeleton" />)}</div>}
        {products?.length === 0 && <div className="empty">No products yet. Check back soon!</div>}
        {products && products.length > 0 && <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </section>

      <section className="cta-band">
        <div>
          <h2>Have a local store? Reach more customers.</h2>
          <p>Join Locora as a seller and sell online in minutes. No storefront needed: we handle discovery, checkout and delivery coordination.</p>
        </div>
        <Link className="btn" href="/seller/apply">Become a seller</Link>
      </section>
    </div>
  </>);
}
