"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, CartData, prefetchApi, primeApiCache } from "@/lib/api";

const CATS = [
  { name: "Grocery", slug: "grocery", icon: "🥦" },
  { name: "Fashion", slug: "fashion", icon: "👗" },
  { name: "Electronics", slug: "electronics", icon: "🎧" },
  { name: "Home & Kitchen", slug: "home-kitchen", icon: "🍳" },
  { name: "Beauty", slug: "beauty", icon: "✨" },
  { name: "Books", slug: "books-stationery", icon: "📚" },
];

const countOf = (c: CartData) => c.items.reduce((s, i) => s + i.quantity, 0);

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => { setQ(sp.get("q") ?? ""); }, [sp]); // keep the box in sync with the URL
  // Cart badge: refreshed on login/logout and whenever any page announces a cart change.
  useEffect(() => {
    if (!user) { setCount(0); return; }
    const load = (e?: Event) => {
      const detail = (e as CustomEvent<CartData | undefined> | undefined)?.detail;
      if (detail) { primeApiCache("/cart", detail); setCount(countOf(detail)); return; }
      api<CartData>("/cart").then((c) => setCount(countOf(c))).catch(() => {});
    };
    load();
    const onCart = (e: Event) => load(e);
    window.addEventListener("locora:cart", onCart);
    return () => window.removeEventListener("locora:cart", onCart);
  }, [user]);
  // Admins: poll for waiting seller applications so a new one shows up on the "Admin" link within ~30 seconds.
  const [pendingApps, setPendingApps] = useState(0);
  useEffect(() => {
    if (user?.role !== "ADMIN") { setPendingApps(0); return; }
    const poll = () => { if (document.visibilityState === "visible") api<{ pendingApplications: number }>("/admin/counts", { cache: false }).then((r) => setPendingApps(r.pendingApplications)).catch(() => {}); };
    poll();
    const t = setInterval(poll, 30_000);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("locora:applications", poll);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", poll); window.removeEventListener("locora:applications", poll); };
  }, [user?.role]);
  const go = () => setOpen(false);
  const activeCat = sp.get("category");
  const warm = (path: string) => { prefetchApi(path); };
  return (
    <>
      <header className="header">
        <div className="container header-row">
          <Link href="/" className="logo" aria-label="Locora home"><span className="logo-mark">L</span>Loc<span>o</span>ra</Link>
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go(); router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products"); }}>
            <input aria-label="Search products" placeholder="Search products, brands and stores…" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn" type="submit">Search</button>
          </form>
          <button className="btn ghost menu-btn" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</button>
          <nav className={`nav ${open ? "open" : ""}`} aria-label="Main" onClick={go}>
            <Link className="nav-link" href="/cart">🛒 Cart{count > 0 && <span className="count">{count}</span>}</Link>
            <Link className="nav-link" href="/wishlist">♡ Wishlist</Link>
            {user ? (<>
              <Link className="nav-link" href="/orders">Orders</Link>
              <Link className="nav-link" href="/account">Account</Link>
              {user.role === "CUSTOMER" && <Link className="nav-link accent" href="/seller/apply">Sell on Locora</Link>}
              {user.role === "SELLER" && <Link className="nav-link accent" href="/seller">Seller Hub</Link>}
              {user.role === "ADMIN" && <Link className="nav-link accent" href="/admin?tab=applications">Admin{pendingApps > 0 && <span className="count">{pendingApps}</span>}</Link>}
              {user.role === "DELIVERY" && <Link className="nav-link accent" href="/delivery">Deliveries</Link>}
              <span className="who">Hi, {user.name.split(" ")[0]}</span>
              <button className="btn ghost sm" onClick={() => { logout(); router.push("/"); }}>Logout</button>
            </>) : (<>
              <Link className="nav-link" href="/login">Login</Link>
              <Link className="btn sm" href="/register">Sign up</Link>
            </>)}
          </nav>
        </div>
        <div className="cat-nav">
          <div className="container">
            <Link className="cat-link" href="/products" onMouseEnter={() => warm("/products")} onFocus={() => warm("/products")}>🛍️ All</Link>
            <Link className={`cat-link ${sp.get("featured") ? "on" : ""}`} href="/products?featured=true" onMouseEnter={() => warm("/products?featured=true")} onFocus={() => warm("/products?featured=true")}>⭐ Featured</Link>
            {CATS.map((c) => (
              <Link
                key={c.slug}
                className={`cat-link ${activeCat === c.slug ? "on" : ""}`}
                href={`/products?category=${c.slug}`}
                onMouseEnter={() => warm(`/products?category=${c.slug}`)}
                onFocus={() => warm(`/products?category=${c.slug}`)}
              >{c.icon} {c.name}</Link>
            ))}
          </div>
        </div>
      </header>
    </>
  );
}
