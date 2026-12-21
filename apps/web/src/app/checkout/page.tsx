"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, Address, CartData } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { rupees } from "@/lib/format";
import { payOnline } from "@/lib/razorpay";
import { useToast } from "@/components/Toast";

const blank = { label: "Home", line1: "", line2: "", city: "", state: "Punjab", pincode: "", phone: "" };

export default function Checkout() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [cart, setCart] = useState<CartData | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [sel, setSel] = useState("");
  const [form, setForm] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"COD" | "ONLINE">("COD");
  const [onlineEnabled, setOnlineEnabled] = useState(false);
  const key = useRef(typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    if (!user) return;
    api<{ onlineEnabled: boolean }>("/payments/config").then((r) => setOnlineEnabled(r.onlineEnabled)).catch(() => {});
    api<CartData>("/cart").then(setCart).catch((e) => setError(e.message));
    api<{ addresses: Address[] }>("/addresses").then((r) => { setAddresses(r.addresses); setSel(r.addresses.find((a) => a.isDefault)?.id ?? r.addresses[0]?.id ?? ""); setAdding(r.addresses.length === 0); }).catch((e) => setError(e.message));
  }, [user]);

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try {
      const r = await api<{ address: Address }>("/addresses", { method: "POST", body: { ...form, line2: form.line2 || undefined } });
      setAddresses([r.address, ...addresses]); setSel(r.address.id); setAdding(false); setForm(blank);
      toast.success("Address saved");
    } catch (err) { const m = (err as Error).message; setError(m); toast.error(m); }
  }
  async function placeOrder() {
    setBusy(true); setError("");
    try {
      const r = await api<{ order: { id: string } }>("/orders", { method: "POST", body: { addressId: sel, paymentMethod: method, idempotencyKey: key.current } });
      window.dispatchEvent(new Event("locora:cart"));
      if (method === "ONLINE" && user) {
        toast.info("Order created. Complete payment to confirm it.");
        try { const out = await payOnline(r.order.id, user); router.push(`/orders/${r.order.id}?${out === "paid" ? "paid=1" : "unpaid=1"}`); }
        catch (e) { const m = (e as Error).message + " Your order is saved. You can pay from My orders."; setError(m); toast.error("Payment was not completed. You can retry from My orders."); setTimeout(() => router.push(`/orders/${r.order.id}?unpaid=1`), 2500); }
        return;
      }
      toast.success("Order placed successfully");
      router.push(`/orders/${r.order.id}?placed=1`);
    } catch (err) { const m = (err as Error).message; setError(m); toast.error(m); setBusy(false); }
  }

  if (!ready) return <div className="container empty" style={{ marginTop: 32 }}>Loading…</div>;
  if (!user) return <div className="container empty" style={{ marginTop: 32 }}>Please <Link href="/login?next=/checkout"><u>log in</u></Link> to check out.</div>;
  if (cart && cart.items.length === 0 && !busy) return <div className="container empty" style={{ marginTop: 32 }}>Your cart is empty. <Link href="/products"><u>Browse products</u></Link></div>;
  const problem = cart?.items.some((i) => i.problem) ?? false;
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="container" style={{ padding: "28px 14px 48px" }}>
      <div className="section-head">
        <div><h1 style={{ margin: 0 }}>Checkout</h1><p className="sub">Confirm your address and payment method</p></div>
        <Link className="section-link" href="/cart">← Back to cart</Link>
      </div>
      {error && <div className="error" role="alert" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="detail" style={{ padding: 0 }}>
        <div className="panel stack">
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>📍 Delivery address</h2>
          {addresses.length === 0 && !adding && <p className="muted">No saved addresses yet.</p>}
          {addresses.map((a) => (
            <label key={a.id} className="pay-option" style={{ alignItems: "flex-start", fontWeight: 400 }}>
              <input type="radio" name="addr" checked={sel === a.id} onChange={() => setSel(a.id)} />
              <span><strong>{a.label}</strong>{a.isDefault && <span className="badge ok" style={{ marginLeft: 6 }}>Default</span>}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.pincode}<br /><span className="muted">{a.phone}</span></span>
            </label>))}
          {!adding && <button className="btn ghost" style={{ alignSelf: "flex-start" }} onClick={() => setAdding(true)}>+ Add new address</button>}
          {adding && (
            <form className="stack" onSubmit={saveAddress}>
              <label htmlFor="c-label">Label</label>
              <input id="c-label" required placeholder="Label (Home, Work)" value={form.label} onChange={set("label")} />
              <label htmlFor="c-l1">Address line 1</label>
              <input id="c-l1" required placeholder="House / flat no., street" value={form.line1} onChange={set("line1")} />
              <label htmlFor="c-l2">Address line 2 (optional)</label>
              <input id="c-l2" placeholder="Area, landmark" value={form.line2} onChange={set("line2")} />
              <div className="row">
                <div className="stack" style={{ flex: "1 1 150px", gap: 6 }}><label htmlFor="c-city">City</label>
                  <input id="c-city" required placeholder="City" value={form.city} onChange={set("city")} /></div>
                <div className="stack" style={{ flex: "1 1 150px", gap: 6 }}><label htmlFor="c-state">State</label>
                  <input id="c-state" required placeholder="State" value={form.state} onChange={set("state")} /></div>
              </div>
              <div className="row">
                <div className="stack" style={{ flex: "1 1 130px", gap: 6 }}><label htmlFor="c-pin">Pincode</label>
                  <input id="c-pin" required aria-label="Pincode" placeholder="Pincode (6 digits)" inputMode="numeric" pattern="[1-9][0-9]{5}" title="6-digit Indian pincode" maxLength={6} value={form.pincode} onChange={set("pincode")} /></div>
                <div className="stack" style={{ flex: "1 1 150px", gap: 6 }}><label htmlFor="c-phone">Phone</label>
                  <input id="c-phone" required aria-label="Phone" placeholder="Phone" inputMode="tel" pattern="[0-9+\- ]{7,15}" title="7-15 digits" value={form.phone} onChange={set("phone")} /></div>
              </div>
              <div className="row">
                <button className="btn" type="submit">Save address</button>
                {addresses.length > 0 && <button className="btn ghost" type="button" onClick={() => setAdding(false)}>Cancel</button>}
              </div>
            </form>)}
        </div>
        <div className="panel stack checkout-summary" style={{ alignSelf: "start" }}>
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Order summary</h2>
          {cart?.items.map((i) => <div key={i.productId} className="summary-line"><span>{i.name} × {i.quantity}</span><span>{rupees(i.linePaise)}</span></div>)}
          <div className="summary-line"><span>Delivery</span><span>{cart?.deliveryFeePaise ? rupees(cart.deliveryFeePaise) : "Free"}</span></div>
          <div className="summary-line total"><span>Total</span><span>{cart ? rupees(cart.totalPaise) : "…"}</span></div>
          <div className="stack" style={{ gap: 8 }}>
            <strong>Payment method</strong>
            <label className="pay-option"><input type="radio" name="pay" checked={method === "COD"} onChange={() => setMethod("COD")} /> 💵 Cash on delivery</label>
            <label className="pay-option" style={{ opacity: onlineEnabled ? 1 : 0.5 }}><input type="radio" name="pay" disabled={!onlineEnabled} checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} /> 💳 Pay online (UPI / card / netbanking)</label>
            {!onlineEnabled && <span className="muted" style={{ fontSize: ".8rem" }}>Online payment is not configured on this server yet.</span>}
          </div>
          {problem && <div className="error">Some items are unavailable. <Link href="/cart"><u>Fix your cart</u></Link> first.</div>}
          <button className="btn block" disabled={busy || !sel || !cart || problem} onClick={placeOrder}>{busy ? "Please wait…" : method === "ONLINE" ? "Place order & pay" : "Place order"}</button>
          <span className="muted" style={{ fontSize: ".78rem" }}>🔒 By placing this order you agree to Locora&apos;s terms of service.</span>
        </div>
      </div>
    </div>
  );
}
