import { API_URL, Product } from "@/lib/api";
import HomeClient, { HomeInitial } from "@/components/HomeClient";

// Rebuilt in the background at most once a minute. Visitors get ready-made HTML that already contains the
// products, so images start downloading immediately instead of after JavaScript has loaded and called the API.
export const revalidate = 60;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

export default async function Page() {
  let initial: HomeInitial = null;
  try {
    const [c, p, f] = await Promise.all([
      get<{ categories: { id: string; name: string; slug: string }[] }>("/categories"),
      get<{ products: Product[]; total: number }>("/products?sort=newest&pageSize=12"),
      get<{ products: Product[] }>("/products?featured=true&pageSize=8"),
    ]);
    initial = { cats: c.categories, products: p.products, total: p.total, featured: f.products };
  } catch { /* API unreachable at build/revalidate time: the client fetches instead */ }
  return <HomeClient initial={initial} />;
}
