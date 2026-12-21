import Link from "next/link";

const FAQS = [
  { q: "How does delivery work?", a: "Orders are fulfilled by local sellers near you. Delivery is a flat ₹40 and free on orders above ₹499. You'll see live status updates in My orders." },
  { q: "What payment methods are supported?", a: "You can pay online via Razorpay (UPI, cards, net banking) or choose cash on delivery where available." },
  { q: "How do I track my order?", a: "Open My orders from the header. Each order shows its current status and per-store fulfilment progress." },
  { q: "Can I cancel an order?", a: "Orders that are still pending can be cancelled before the seller confirms them. Once packed, contact the seller through the order page." },
  { q: "How do I become a seller?", a: "Create an account, go to Sell on Locora and submit your store details. Our team reviews applications and approves verified local businesses." },
  { q: "How do I return a product?", a: "Reach out through the order details or email our support team within the return window and we'll help coordinate with the seller." },
];

export default function HelpPage() {
  return (
    <div className="container" style={{ padding: "32px 16px 56px", maxWidth: 860 }}>
      <h1 style={{ marginTop: 0 }}>Help &amp; support</h1>
      <p className="muted" style={{ marginBottom: 24 }}>Answers to common questions about shopping, delivery and selling on Locora.</p>
      <div className="stack" style={{ gap: 12 }}>
        {FAQS.map((f) => (
          <details key={f.q} className="panel" style={{ cursor: "pointer" }}>
            <summary style={{ fontWeight: 700 }}>{f.q}</summary>
            <p className="muted" style={{ marginTop: 10 }}>{f.a}</p>
          </details>
        ))}
      </div>
      <div className="panel stack" style={{ marginTop: 24 }}>
        <strong>Still need help?</strong>
        <p className="muted">Check your <Link href="/orders"><u>orders</u></Link> or <Link href="/account"><u>account</u></Link>, or reach out to us at <a href="mailto:support@locora.local"><u>support@locora.local</u></a>.</p>
      </div>
    </div>
  );
}
