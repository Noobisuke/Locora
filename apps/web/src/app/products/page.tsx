"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, Product } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

function Listing() {
  const sp = useSearchParams();
  const router = useRouter();
  const [cats, setCats] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [data, setData] = useState<{ products: Product[]; total: number; pageSize: number } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const params = sp.toString();
  const [min, setMin] = useState(sp.get("minPrice") ? String(Number(sp.get("minPrice")) / 100) : "");
  const [max, setMax] = useState(sp.get("maxPrice") ? String(Number(sp.get("maxPrice")) / 100) : "");

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page"); // any filter change goes back to page 1
    router.push(next.toString() ? `/products?${next.toString()}` : "/products");
  };
  useEffect(() => { api<{ categories: typeof cats }>("/categories").then((r) => setCats(r.categories)).catch(() => {}); }, []);
  useEffect(() => {
    const next = new URLSearchParams(params);
    setMin(next.get("minPrice") ? String(Number(next.get("minPrice")) / 100) : "");
    setMax(next.get("maxPrice") ? String(Number(next.get("maxPrice")) / 100) : "");
    setError(""); setLoading(true);
    let alive = true;
    // Keep the previous results on screen while the next page loads; the cache serves repeat tabs instantly.
    api<{ products: Product[]; total: number; pageSize: number }>(params ? `/products?${params}` : "/products")
      .then((r) => { if (alive) { setData(r); setLoading(false); } })
      .catch((e) => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
  }, [params]);

  const q = sp.get("q");
  const catSlug = sp.get("category");
  const cat = cats.find((c) => c.slug === catSlug);
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const hasFilters = !!(q || catSlug || sp.get("minPrice") || sp.get("maxPrice") || sp.get("featured"));
  return (
    <div className="container layout">
      <aside className="panel stack filters" aria-label="Filters">
        <h3>Filters</h3>
        <label htmlFor="cat">Category</label>
        <select id="cat" value={catSlug ?? ""} onChange={(e) => set({ category: e.target.value })}>
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <label htmlFor="sort">Sort by</label>
        <select id="sort" value={sp.get("sort") ?? "newest"} onChange={(e) => set({ sort: e.target.value })}>
          <option value="newest">Newest first</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
        </select>
        <label htmlFor="minp">Price range (₹)</label>
        <div className="row"><input id="minp" aria-label="Min price" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} />
          <input aria-label="Max price" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} /></div>
        <div className="filter-actions">
          <button className="btn" onClick={() => set({ minPrice: min ? String(Math.round(Number(min) * 100)) : "", maxPrice: max ? String(Math.round(Number(max) * 100)) : "" })}>Apply price</button>
          {hasFilters && <button className="btn ghost" onClick={() => router.push("/products")}>Clear all filters</button>}
        </div>
        <div className="trust-item" style={{ marginTop: 6 }}>
          <span className="ic">🚚</span><div><b>Free delivery</b><span>On orders above ₹499</span></div>
        </div>
      </aside>
      <section aria-busy={loading}>
        <div className="results-head">
          <div>
            <h1 style={{ fontSize: "1.5rem", margin: 0 }}>{q ? `Results for “${q}”` : cat ? cat.name : sp.get("featured") ? "Featured products" : "All products"}</h1>
            {data && <p className="sub" style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: ".86rem" }}>{data.total} product{data.total === 1 ? "" : "s"} found{loading ? " · updating…" : ""}</p>}
          </div>
        </div>
        {hasFilters && (
          <div className="active-filters">
            {q && <button className="chip on" onClick={() => set({ q: "" })}>Search: {q} ✕</button>}
            {catSlug && <button className="chip on" onClick={() => set({ category: "" })}>{cat?.name ?? catSlug} ✕</button>}
            {sp.get("featured") && <button className="chip on" onClick={() => set({ featured: "" })}>Featured ✕</button>}
            {(sp.get("minPrice") || sp.get("maxPrice")) && <button className="chip on" onClick={() => set({ minPrice: "", maxPrice: "" })}>Price filter ✕</button>}
          </div>
        )}
        {error && <div className="error">{error}</div>}
        {!data && !error && <div className="grid">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton" />)}</div>}
        {data?.products.length === 0 && <div className="empty">No products match your filters. <button className="btn sm" style={{ marginLeft: 8 }} onClick={() => router.push("/products")}>Clear filters</button></div>}
        {data && data.products.length > 0 && <>
          <div className={`grid${loading ? " grid-loading" : ""}`}>{data.products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}</div>
          {pages > 1 && <nav className="pager" aria-label="Pagination">
            <button className="btn ghost" disabled={loading || page <= 1} onClick={() => set({ page: String(page - 1) })}>← Previous</button>
            <span>Page {page} of {pages}</span>
            <button className="btn ghost" disabled={loading || page >= pages} onClick={() => set({ page: String(page + 1) })}>Next →</button>
          </nav>}</>}
      </section>
    </div>
  );
}
export default function ProductsPage() { return <Suspense fallback={<div className="container empty">Loading…</div>}><Listing /></Suspense>; }
