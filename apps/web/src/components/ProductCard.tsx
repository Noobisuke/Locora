import Link from "next/link";
import { prefetchApi, Product } from "@/lib/api";
import { rupees } from "@/lib/format";
import SafeImage from "./SafeImage";

export default function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const off = p.originalPricePaise && p.originalPricePaise > p.pricePaise
    ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100)
    : 0;
  const warm = () => { prefetchApi(`/products/${p.id}`); };
  return (
    <Link href={`/products/${p.id}`} className="card" onMouseEnter={warm} onFocus={warm} onTouchStart={warm}>
      <div className="card-media">
        {off > 0 && <span className="discount-tag">{off}% OFF</span>}
        <SafeImage src={p.images[0]?.url} alt={p.name} priority={priority} sizes="(max-width: 560px) 46vw, (max-width: 900px) 30vw, 220px" />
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
