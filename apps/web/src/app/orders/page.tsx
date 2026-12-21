"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Order } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { rupees } from "@/lib/format";

const STATUS_CLASS: Record<string, string> = {
  PENDING: "warn", CONFIRMED: "", PROCESSING: "", OUT_FOR_DELIVERY: "", DELIVERED: "ok", CANCELLED: "bad",
};

export default function Orders() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (user) api<{ orders: Order[] }>("/orders").then((r) => setOrders(r.orders)).catch((e) => setError(e.message)); }, [user]);
  if (!ready) return <div className="container empty" style={{ marginTop: 32 }}>Loading…</div>;
  if (!user) return <div className="container empty" style={{ marginTop: 32 }}>Please <Link href="/login?next=/orders"><u>log in</u></Link>.</div>;
  return (
    <div className="container" style={{ padding: "28px 14px 48px" }}>
      <div className="section-head">
        <div><h1 style={{ margin: 0 }}>My orders</h1><p className="sub">Track and manage your purchases</p></div>
        <Link className="section-link" href="/products">Continue shopping →</Link>
      </div>
      {error && <div className="error">{error}</div>}
      {!orders && !error && <div className="stack"><div className="skeleton" style={{ minHeight: 86 }} /><div className="skeleton" style={{ minHeight: 86 }} /></div>}
      {orders?.length === 0 && <div className="empty"><div style={{ fontSize: "2rem", marginBottom: 8 }}>📦</div><p style={{ marginBottom: 14 }}>No orders yet.</p><Link href="/products" className="btn">Start shopping</Link></div>}
      <div className="stack">{orders?.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="panel row order-card" style={{ justifyContent: "space-between" }}>
          <div><strong>Order #{o.id.slice(-8).toUpperCase()}</strong><div className="muted">{new Date(o.createdAt).toLocaleString("en-IN")} · {o.items.length} item{o.items.length === 1 ? "" : "s"}</div></div>
          <div className="row"><span className={`badge ${STATUS_CLASS[o.status] ?? ""}`}>{o.status.replaceAll("_", " ")}</span><strong>{rupees(o.totalPaise)}</strong></div>
        </Link>))}</div>
    </div>
  );
}
