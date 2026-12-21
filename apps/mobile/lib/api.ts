import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Points at the deployed Locora API so the app works on any device/network.
// Override with EXPO_PUBLIC_API_URL only if the API domain changes.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://mylocoraapi.vercel.app/api").replace(/\/+$/, "");
let token: string | null = null;

const TOKEN_KEY = "locora_token";

// SecureStore is native-only. On Expo web (and during static rendering) fall back to localStorage
// so the same code runs on Android, iOS and the browser.
function webStorage(): Storage | null {
  try {
    return Platform.OS === "web" && typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

// Keeps the server's whole reply so screens can read `code`, `email`, `devCode`...
export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, any> = {}) { super(message); }
}

export async function loadToken(): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      token = webStorage()?.getItem(TOKEN_KEY) ?? null;
    } else {
      token = await SecureStore.getItemAsync(TOKEN_KEY);
    }
  } catch {
    token = null;
  }
  return token;
}

export async function setToken(t: string | null) {
  token = t;
  try {
    if (Platform.OS === "web") {
      const store = webStorage();
      if (t) store?.setItem(TOKEN_KEY, t); else store?.removeItem(TOKEN_KEY);
    } else if (t) {
      await SecureStore.setItemAsync(TOKEN_KEY, t);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode, locked device). The in-memory token still works
    // for the current session; it will simply not persist across restarts.
  }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? "GET",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your internet connection or the API address and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = data.details ? Object.values(data.details as Record<string, string[]>).find((m) => m?.length) : undefined;
    throw new ApiError(res.status, first ? first[0] : data.error ?? "Something went wrong", data);
  }
  return data as T;
}
