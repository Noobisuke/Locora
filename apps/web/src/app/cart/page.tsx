"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, CartData, primeApiCache } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { rupees } from "@/lib/format";
import SafeImage from "@/components/SafeImage";
import { useToast } from "@/components/Toast";

export default function CartPage() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState<CartData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (user) api<CartData>("/cart").then(setCart).catch((e) => setError(e.message)); }, [user]);
  async function setQty(productId: string, quantity: number) {
    setError("");
    try {
      const updated = await api<CartData>("/cart/items", { method: "PUT", body: { productId, quantity } });
      const before = cart?.subtotalPaise ?? 0;
      setCart(updated);
      primeApiCache("/cart", updated);
      window.dispatchEvent(new CustomEvent("locora:cart", { detail: updated }));
      if (quantity <= 0) toast.info("Removed from cart");
      else if (before < 49900 && updated.subtotalPaise >= 49900) toast.success("Free delivery unlocked!");
    } catch (e) { const m = (e as Error).message; setError(m); toast.error(m); }
  }
  if (!ready) return <div className="container empty" style={{ marginTop: 32 }}>Loading…</div>;
  if (!user) return <div className="container empty" style={{ marginTop: 32 }}>Please <Link href="/login?next=/cart"><u>log in</u></Link> to see your cart.</div>;
  if (!cart && !error) return <div className="container"><div className="skeleton" style={{ marginTop: 28, minHeight: 260 }} /></div>;
  const blocked = cart?.items.some((i) => i.problem) ?? false;
  const itemsCount = cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
  const progress = Math.min(100, Math.round(((cart?.subtotalPaise ?? 0) / 49900) * 100));
  return (
    <div className="container" style={{ padding: "28px 14px 48px" }}>
      <div className="section-head">
        <div><h1 style={{ margin: 0 }}>Your cart</h1><p className="sub">{itemsCount} item{itemsCount === 1 ? "" : "s"} from local stores</p></div>
        <Link className="section-link" href="/products">← Continue shopping</Link>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {cart && cart.items.length === 0 && (
        <div className="empty">
          <div style={{ fontSize: "2rem", marginBottom: 8 }}>🛒</div>
          <p style={{ marginBottom: 14 }}>Your cart is empty.</p>
          <Link href="/products" className="btn">Browse products</Link>
        </div>
      )}
      {cart && cart.items.length > 0 && (
        <div className="cart-layout">
          <div className="panel">
            {cart.items.map((i) => (
              <div className="line" key={i.productId}>
                <SafeImage src={i.image} alt={i.name} sizes="76px" />
                <div className="grow">
                  <Link href={`/products/${i.productId}`}><strong>{i.name}</strong></Link>
                  <div className="muted">{i.store.name} · {rupees(i.unitPricePaise)} each</div>
                  {i.problem && <span className="badge bad" style={{ marginTop: 4 }}>{i.problem}</span>}
                </div>
                <div className="qty" aria-label={`Quantity for ${i.name}`}>
                  <button aria-label="Decrease quantity" onClick={() => setQty(i.productId, i.quantity - 1)}>−</button>
                  <strong>{i.quantity}</strong>
                  <button aria-label="Increase quantity" onClick={() => setQty(i.productId, i.quantity + 1)}>+</button>
                </div>
                <div style={{ minWidth: 80, textAlign: "right" }}><strong>{rupees(i.linePaise)}</strong></div>
                <button className="btn link sm" onClick={() => setQty(i.productId, 0)} aria-label={`Remove ${i.name}`}>Remove</button>
              </div>
            ))}
          </div>
          <div className="panel stack" style={{ alignSelf: "start" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Order summary</h2>
            {cart.deliveryFeePaise > 0 ? (
              <div className="free-ship">
                Add <strong>{rupees(49900 - cart.subtotalPaise)}</strong> more to get <strong>free delivery</strong>.
                <div className="progress"><span style={{ width: `${progress}%` }} /></div>
              </div>
            ) : (
              <div className="free-ship">🎉 You&apos;ve unlocked <strong>free delivery</strong>!</div>
            )}
            <div className="summary-line"><span>Subtotal</span><strong>{rupees(cart.subtotalPaise)}</strong></div>
            <div className="summary-line"><span>Delivery</span><strong style={cart.deliveryFeePaise === 0 ? { color: "var(--ok)" } : undefined}>{cart.deliveryFeePaise ? rupees(cart.deliveryFeePaise) : "Free"}</strong></div>
            <div className="summary-line total"><span>Total</span><span>{rupees(cart.totalPaise)}</span></div>
            {blocked && <div className="error">Fix or remove unavailable items before checkout.</div>}
            {blocked ? <button className="btn block" disabled>Checkout</button> : <Link className="btn block" href="/checkout">Proceed to checkout →</Link>}
            <span className="muted" style={{ fontSize: ".78rem" }}>🔒 Secure checkout · Final amount confirmed by the server when you place the order.</span>
          </div>
        </div>
      )}
    </div>
  );
}
