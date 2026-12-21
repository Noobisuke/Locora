import { useState } from "react";
import { Image, Pressable, StyleProp, Text, View, ViewStyle } from "react-native";
import { C } from "@/lib/theme";

// Square-cropped image with a letter fallback if the URL is missing or fails to load.
export default function Img({ uri, label, style }: { uri?: string | null; label: string; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[{ aspectRatio: 1, backgroundColor: "#f5f5f4", alignItems: "center", justifyContent: "center", overflow: "hidden" }, style]}>
      {uri && !failed ? <Image source={{ uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" onError={() => setFailed(true)} />
        : <Text style={{ fontSize: 36, fontWeight: "800", color: "#a8a29e" }} accessibilityLabel="No image">{label.charAt(0).toUpperCase()}</Text>}
    </View>
  );
}

export const Btn = ({ title, onPress, disabled, kind }: { title: string; onPress: () => void; disabled?: boolean; kind?: "ghost" | "danger" }) => (
  <Pressable onPress={disabled ? undefined : onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
    style={({ pressed }) => ({
      paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      backgroundColor: kind === "ghost" ? "transparent" : kind === "danger" ? C.danger : C.brand,
      borderWidth: kind === "ghost" ? 1 : 0, borderColor: kind === "ghost" ? C.brand : "transparent",
    })}>
    <Text style={{ fontWeight: "700", fontSize: 15, color: kind === "ghost" ? C.brand : "#fff" }}>{title}</Text>
  </Pressable>
);
