import { Redirect, Stack } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/utils/theme";

export default function SellerLayout() {
  const role = useAuthStore((s) => s.role);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) return <Redirect href="/auth/login" />;
  if (role !== "ROLE_SELLER") return <Redirect href="/pending" />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
