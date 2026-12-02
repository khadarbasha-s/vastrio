import { Redirect, Tabs } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/utils/theme";

export default function CustomerLayout() {
  const role = useAuthStore((s) => s.role);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) return <Redirect href="/auth/login" />;
  if (role !== "ROLE_CUSTOMER") return <Redirect href="/pending" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="home" options={{ title: "Shop" }} />
      <Tabs.Screen name="categories" options={{ title: "Categories" }} />
      <Tabs.Screen name="wishlist" options={{ title: "Wishlist" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      <Tabs.Screen name="addresses" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="product/[id]" options={{ href: null, headerShown: true, title: "Product" }} />
    </Tabs>
  );
}
