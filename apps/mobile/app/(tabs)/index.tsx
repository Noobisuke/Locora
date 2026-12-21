import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { C, rupees, shadow } from "@/lib/theme";
import Img, { Btn } from "@/components/Img";

type P = { id: string; name: string; pricePaise: number; originalPricePaise: number | null; stock: number; images: { url: string }[]; store: { name: string } };

const CAT_ICONS: Record<string, string> = {
  grocery: "🥦", fashion: "👗", electronics: "🎧", "home-kitchen": "🍳", beauty: "✨", "books-stationery": "📚",
};

export default function Home() {
  const router = useRouter();
  const [cats, setCats] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [cat, setCat] = useState(""); const [q, setQ] = useState(""); const [query, setQuery] = useState("");
  const [items, setItems] = useState<P[] | null>(null); const [error, setError] = useState(""); const [refreshing, setRefreshing] = useState(false);

  // Debounce so typing doesn't fire a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setError("");
    try {
      const qs = new URLSearchParams({ sort: "newest", pageSize: "40" }); if (cat) qs.set("category", cat); if (query) qs.set("q", query);
      setItems((await api<{ products: P[] }>(`/products?${qs}`)).products);
    } catch (e) { setError((e as Error).message); setItems([]); }
  }, [cat, query]);
  useEffect(() => { api<{ categories: typeof cats }>("/categories").then((r) => setCats(r.categories)).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);

  const header = (
    <View>
      <View style={{ backgroundColor: C.brand, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <Text style={{ color: "#fcd34d", fontWeight: "700", fontSize: 12, letterSpacing: 0.5 }}>📍 YOUR NEIGHBOURHOOD MARKETPLACE</Text>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 6, lineHeight: 30 }}>Everything Around You,{"\n"}Your City, Your Store.</Text>
        <Text style={{ color: "rgba(255,255,255,.82)", marginTop: 6 }}>Shop from trusted local stores - fast delivery to your door.</Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
          <View style={{ backgroundColor: "rgba(255,255,255,.14)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>🚚 Free delivery above ₹499</Text></View>
        </View>
      </View>
      <View style={{ paddingHorizontal: 12, paddingTop: 14, gap: 10 }}>
        <TextInput placeholder="Search products near you" placeholderTextColor="#a8a29e" value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={load}
          style={{ backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 18, height: 48, fontSize: 15, color: C.ink }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[{ id: "", name: "All", slug: "" }, ...cats].map((c) => (
            <Pressable key={c.id || "all"} onPress={() => setCat(c.slug)} style={{ paddingHorizontal: 14, height: 38, justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: cat === c.slug ? C.brand : C.line, backgroundColor: cat === c.slug ? C.brand : "#fff" }}>
              <Text style={{ color: cat === c.slug ? "#fff" : C.ink, fontWeight: "600", fontSize: 13 }}>{c.slug ? `${CAT_ICONS[c.slug] ?? "🛍️"} ` : ""}{c.name}</Text></Pressable>))}
        </ScrollView>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 18, paddingBottom: 4 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: C.ink }}>{query ? `Results for “${query}”` : cat ? cats.find((c) => c.slug === cat)?.name ?? "Products" : "Recently added"}</Text>
        <Text style={{ color: C.muted, fontSize: 12 }}>{items ? `${items.length} product${items.length === 1 ? "" : "s"}` : ""}</Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {!items ? (
        <View style={{ flex: 1 }}>
          {header}
          <ActivityIndicator style={{ marginTop: 40 }} color={C.brand} />
        </View>
      ) : (
        <FlatList data={items} numColumns={2} keyExtractor={(p) => p.id} ListHeaderComponent={header} contentContainerStyle={{ paddingBottom: 28 }}
          columnWrapperStyle={{ paddingHorizontal: 8 }}
          refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", padding: 32, gap: 12 }}>
              <Text style={{ color: error ? C.danger : C.muted, textAlign: "center" }}>{error || "No products found. Try another search or category."}</Text>
              {error ? <View style={{ alignSelf: "stretch" }}><Btn title="Retry" kind="ghost" onPress={load} /></View> : null}
            </View>}
          ListFooterComponent={
            <View style={{ margin: 14, marginTop: 24, backgroundColor: C.brandTint, borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: C.brandSoft }}>
              <Text style={{ fontWeight: "800", color: C.brandDark, fontSize: 15 }}>🏪 Have a local store?</Text>
              <Text style={{ color: C.muted, fontSize: 13, lineHeight: 19 }}>Join Locora as a seller from the website and reach more customers in your city.</Text>
            </View>}
          renderItem={({ item: p }) => {
            const off = p.originalPricePaise && p.originalPricePaise > p.pricePaise ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100) : 0;
            return (
              <Pressable onPress={() => router.push(`/product/${p.id}`)} style={{ flex: 1, maxWidth: "50%", margin: 6, backgroundColor: "#fff", borderRadius: 16, overflow: "hidden", ...shadow }}>
                <View>
                  <Img uri={p.images[0]?.url} label={p.name} />
                  {off > 0 ? <View style={{ position: "absolute", top: 8, left: 8, backgroundColor: C.accent, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}><Text style={{ fontSize: 11, fontWeight: "800", color: "#1c1917" }}>{off}% OFF</Text></View> : null}
                </View>
                <View style={{ padding: 10, gap: 3 }}>
                  <Text numberOfLines={2} style={{ fontWeight: "700", color: C.ink, fontSize: 14, lineHeight: 19, minHeight: 38 }}>{p.name}</Text>
                  <Text style={{ color: C.muted, fontSize: 11 }} numberOfLines={1}>🏪 {p.store.name}</Text>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 2 }}>
                    <Text style={{ fontWeight: "800", fontSize: 15, color: C.ink }}>{rupees(p.pricePaise)}</Text>
                    {off > 0 && p.originalPricePaise ? <Text style={{ color: "#a8a29e", textDecorationLine: "line-through", fontSize: 12 }}>{rupees(p.originalPricePaise)}</Text> : null}
                  </View>
                  <Text style={{ color: p.stock > 0 ? C.ok : C.danger, fontSize: 11, fontWeight: "600" }}>{p.stock > 0 ? (p.stock <= 5 ? `Only ${p.stock} left` : "In stock") : "Out of stock"}</Text>
                </View>
              </Pressable>
            );
          }} />
      )}
    </View>
  );
}
