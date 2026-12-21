// Normalise the base URL so a trailing slash in the env var never produces "//" inside request paths.
// Points at the deployed Locora API. Override with NEXT_PUBLIC_API_URL only if the API domain changes.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://mylocoraapi.vercel.app/api").replace(/\/+$/, "");
export const TOKEN_KEY = "locora_token";

export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, any> = {}) { super(message); }
}

// Short lived in-memory GET cache. Keeps tab switches and back/forward navigation instant while
// any mutation invalidates the cached reads it could affect.
type CacheEntry = { data: unknown; at: number; ttl: number };
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();
let epoch = 0;

const readToken = () => (typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null);
const isPublicPath = (path: string) => path.startsWith("/products") || path.startsWith("/categories");
// Public data is keyed only by path so it is shared across login state and can be cached at the CDN.
// Private reads (cart, orders, wishlist) are keyed by token so one account never sees another's data.
const keyFor = (path: string) => (isPublicPath(path) ? path : `${readToken() ?? "-"}:${path}`);
const ttlFor = (path: string) => (isPublicPath(path) ? 120_000 : 20_000);

export function clearApiCache() {
  epoch++;
  cache.clear();
  inflight.clear();
}

// Drops cached reads after a write. Cart/wishlist/address/order writes keep the product listing
// cache warm; everything else (seller, admin, reviews, uploads) clears all cached reads.
function invalidateAfterMutation(path: string) {
  epoch++;
  inflight.clear();
  const privateOnly = path.startsWith("/cart") || path.startsWith("/wishlist") || path.startsWith("/orders")
    || path.startsWith("/addresses") || path.startsWith("/payments") || path.startsWith("/auth");
  if (!privateOnly) { cache.clear(); return; }
  for (const k of [...cache.keys()]) {
    if (!k.startsWith("/")) cache.delete(k); // keep public paths; drop every token-scoped entry
  }
}

// Store a fresh server response (for example the cart returned by PUT /cart/items) so the next
// GET on another component is served from memory instead of the network.
export function primeApiCache<T>(path: string, data: T) {
  cache.set(keyFor(path), { data, at: Date.now(), ttl: ttlFor(path) });
}

export function prefetchApi(path: string) {
  return api(path).catch(() => undefined);
}

type ApiOpts = { method?: string; body?: unknown; cache?: boolean };

export function api<T>(path: string, opts: ApiOpts = {}): Promise<T> {
  const method = (opts.method ?? "GET").toUpperCase();
  const isGet = method === "GET";
  const useCache = isGet && opts.cache !== false;
  const token = readToken();
  const key = keyFor(path);
  if (useCache) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < hit.ttl) return Promise.resolve(hit.data as T);
    const pending = inflight.get(key);
    if (pending) return pending as Promise<T>;
  }
  const startEpoch = epoch;
  // Only send Content-Type when there is a body. A bodyless GET without custom headers is a "simple" CORS
  // request, so the browser skips the extra OPTIONS preflight round trip for all public catalogue reads.
  const headers: Record<string, string> = opts.body ? { "Content-Type": "application/json" } : {};
  if (token && !isPublicPath(path)) headers.Authorization = `Bearer ${token}`;
  const run = (async (): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    } catch {
      throw new ApiError(0, "Cannot reach the server. Check your internet connection or try again in a moment.");
    }
    if (res.status === 204) {
      if (useCache && epoch === startEpoch) cache.set(key, { data: undefined, at: Date.now(), ttl: ttlFor(path) });
      return undefined as T;
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && token && typeof window !== "undefined") window.dispatchEvent(new Event("locora:unauthorized"));
    if (!res.ok) throw new ApiError(res.status, apiMessage(data), data);
    if (!isGet) {
      invalidateAfterMutation(path);
    } else if (useCache && epoch === startEpoch) {
      cache.set(key, { data, at: Date.now(), ttl: ttlFor(path) });
    }
    return data as T;
  })();
  if (useCache) {
    inflight.set(key, run);
    const cleanup = () => { if (inflight.get(key) === run) inflight.delete(key); };
    run.then(cleanup, cleanup);
  }
  return run;
}

// Turns the server's {error, details:{field:[msgs]}} into one readable sentence.
export function apiMessage(data: { error?: string; details?: Record<string, string[] | undefined> }): string {
  const first = data.details ? Object.entries(data.details).find(([, m]) => m && m.length) : undefined;
  if (first) return `${first[0]}: ${first[1]![0]}`;
  return data.error ?? "Something went wrong";
}

export type Product = {
  id: string; name: string; description: string; pricePaise: number; originalPricePaise: number | null; stock: number; isFeatured?: boolean;
  images: { id: string; url: string }[]; store: { id: string; name: string }; category: { name: string; slug: string };
};
export type CartData = {
  items: { productId: string; name: string; image: string | null; store: { name: string }; unitPricePaise: number; quantity: number; stock: number; problem: string | null; linePaise: number }[];
  subtotalPaise: number; deliveryFeePaise: number; totalPaise: number;
};
export type Address = { id: string; label: string; line1: string; line2: string | null; city: string; state: string; pincode: string; phone: string; isDefault: boolean };
export type Order = {
  id: string; status: string; subtotalPaise: number; deliveryFeePaise: number; totalPaise: number; createdAt: string;
  items: { id: string; productId: string; productName: string; unitPricePaise: number; quantity: number }[];
  payments: { method: string; status: string }[]; address: Address;
  fulfillments: { id: string; status: string; store: { name: string }; delivery: { status: string } | null }[];
};

export async function apiUpload<T>(path: string, file: File): Promise<T> {
  const token = readToken();
  const fd = new FormData();
  fd.append("image", file);
  let res: Response;
  try { res = await fetch(`${API_URL}${path}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd }); }
  catch { throw new ApiError(0, "Cannot reach the server."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Upload failed");
  clearApiCache();
  return data as T;
}
