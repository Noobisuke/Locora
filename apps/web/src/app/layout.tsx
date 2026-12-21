import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/Toast";
import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: { default: "Locora - Everything Around You", template: "%s · Locora" },
  description: "Shop groceries, fashion, electronics and more from trusted local stores in your city. Fast local delivery, easy returns.",
  applicationName: "Locora",
  keywords: ["local shopping", "online store", "grocery delivery", "local sellers", "Locora"],
  // Security headers via meta tags (supplements the server-side headers from the API)
  referrer: "strict-origin-when-cross-origin",
  // Note: Full CSP is set on the server (API). This meta provides additional client-side hardening.
  applesicontouch: "images/touch-icon-180x180.png",
  tiles: {
    image: "/images/tile-144x144.png",
    color: "#0f766e",
  },
  openGraph: {
    title: "Locora - Everything Around You",
    description: "Your City, Your Store. Shop from trusted local stores with fast delivery.",
    siteName: "Locora",
    type: "website",
  },
  icons: { icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%230f766e'/><text x='32' y='45' font-family='Arial,sans-serif' font-size='38' font-weight='800' text-anchor='middle' fill='%23fff'>L</text></svg>" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f766e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <ToastProvider>
        <AuthProvider>
          <a className="skip" href="#main">Skip to content</a>
          <div className="announce"><div className="container">🚚 <span><strong>Free delivery</strong> on orders above ₹499 · Shop local, support your city</span></div></div>
          <Suspense fallback={<header className="header"><div className="container header-row"><span className="logo"><span className="logo-mark">L</span>Loc<span>o</span>ra</span></div></header>}><Header /></Suspense>
          <main id="main">{children}</main>
          <Footer />
        </AuthProvider>
      </ToastProvider>
    </body></html>
  );
}
