import Link from "next/link";

const CATS = [
  { name: "Grocery", slug: "grocery", icon: "🥦" },
  { name: "Fashion", slug: "fashion", icon: "👗" },
  { name: "Electronics", slug: "electronics", icon: "🎧" },
  { name: "Home & Kitchen", slug: "home-kitchen", icon: "🍳" },
  { name: "Beauty", slug: "beauty", icon: "✨" },
  { name: "Books & Stationery", slug: "books-stationery", icon: "📚" },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="logo"><span className="logo-mark">L</span>Loc<span>o</span>ra</Link>
            <p>Everything Around You, Your City, Your Store. A marketplace that connects neighbourhood sellers with shoppers nearby.</p>
            <div className="footer-badges"><span>🔒 Secure payments</span><span>🚚 Fast local delivery</span></div>
          </div>
          <div className="footer-col">
            <h4>Shop</h4>
            <Link href="/products">All products</Link>
            {CATS.map((c) => <Link key={c.slug} href={`/products?category=${c.slug}`}>{c.name}</Link>)}
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <Link href="/account">My account</Link>
            <Link href="/orders">My orders</Link>
            <Link href="/cart">Cart</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/addresses">Addresses</Link>
          </div>
          <div className="footer-col">
            <h4>Partner with us</h4>
            <Link href="/seller/apply">Become a seller</Link>
            <Link href="/seller">Seller dashboard</Link>
            <Link href="/delivery">Deliver with Locora</Link>
            <Link href="/help">Help & support</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Locora. All rights reserved.</span>
          <span>Made for local shops · Everything Around You</span>
        </div>
      </div>
    </footer>
  );
}
