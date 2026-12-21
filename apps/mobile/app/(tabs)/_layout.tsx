import { Text } from "react-native";
import { Tabs } from "expo-router";
import { C } from "@/lib/theme";

const icon = (emoji: string, focused: boolean) => <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.55 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: C.brand, tabBarInactiveTintColor: C.muted, headerTintColor: C.brand,
      headerTitleStyle: { fontWeight: "800", fontSize: 19 },
      tabBarStyle: { backgroundColor: "#fff", borderTopColor: C.line, height: 62, paddingTop: 6, paddingBottom: 8 },
      tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
    }}>
      <Tabs.Screen name="index" options={{ title: "Home", headerTitle: "Locora", tabBarIcon: ({ focused }) => icon("🏠", focused) }} />
      <Tabs.Screen name="cart" options={{ title: "Cart", tabBarIcon: ({ focused }) => icon("🛒", focused) }} />
      <Tabs.Screen name="orders" options={{ title: "Orders", tabBarIcon: ({ focused }) => icon("📦", focused) }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ focused }) => icon("👤", focused) }} />
    </Tabs>
  );
}
