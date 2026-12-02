import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/utils/theme";

export default function Index() {
  const { isAuthenticated, isLoading, role } = useAuthStore();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!isAuthenticated) return <Redirect href="/auth/login" />;
  if (role === "ROLE_CUSTOMER") return <Redirect href="/home" />;
  if (role === "ROLE_SELLER") return <Redirect href="/seller/home" />;
  return <Redirect href="/pending" />;
}
