import Link from "next/link";
import { Product } from "@/lib/api";
import { rupees } from "@/lib/format";
import SafeImage from "./SafeImage";

export default function ProductCard({ p }: { p: Product }) {
  const off = p.originalPricePaise && p.originalPricePaise > p.pricePaise
    ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100)
    : 0;
  return (
    <Link href={`/products/${p.id}`} className="card">
      <div className="card-media">
        {off > 0 && <span className="discount-tag">{off}% OFF</span>}
        <SafeImage src={p.images[0]?.url} alt={p.name} />
      </div>
      <div className="card-body">
        <strong>{p.name}</strong>
        <span className="card-store">🏪 {p.store.name}</span>
        <div className="price-row">
          <span className="price">{rupees(p.pricePaise)}</span>
          {off > 0 && p.originalPricePaise && <span className="old">{rupees(p.originalPricePaise)}</span>}
        </div>
        <span className={`badge ${p.stock > 0 ? "ok" : "bad"}`} style={{ alignSelf: "flex-start" }}>
          {p.stock > 0 ? (p.stock <= 5 ? `Only ${p.stock} left` : "In stock") : "Out of stock"}
        </span>
      </div>
    </Link>
  );
}
