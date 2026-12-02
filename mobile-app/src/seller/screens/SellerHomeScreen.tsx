import React from "react";
import { View, Text, ScrollView, ActivityIndicator, Pressable, StyleSheet, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { sellerApi } from "@/seller/api";
import OnboardingScreen from "@/seller/screens/OnboardingScreen";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/utils/theme";

export default function SellerHomeScreen() {
  const profile = useQuery({
    queryKey: ["seller-profile"],
    queryFn: sellerApi.profile,
    retry: (count, err: any) => err?.response?.status !== 404 && count < 2,
  });
  const products = useQuery({ queryKey: ["seller-products"], queryFn: sellerApi.products, enabled: profile.data?.status === "APPROVED" });
  const inventory = useQuery({ queryKey: ["seller-inventory"], queryFn: sellerApi.inventory, enabled: profile.data?.status === "APPROVED" });

  if (profile.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  if (profile.error && (profile.error as any)?.response?.status === 404) return <OnboardingScreen />;
  if (profile.isError || !profile.data) {
    return <Text style={styles.error}>Could not load your seller profile. Pull to retry.</Text>;
  }

  const seller = profile.data;

  if (seller.status === "PENDING") {
    return (
      <View style={styles.center}>
        <Text style={styles.badgePending}>UNDER REVIEW</Text>
        <Text style={styles.title}>Thanks, {seller.shop_name}!</Text>
        <Text style={styles.sub}>
          An admin is reviewing your business details. You can list products as soon as you are approved.
        </Text>
        <Pressable style={styles.ghost} onPress={() => profile.refetch()}>
          <Text style={styles.ghostText}>Check status</Text>
        </Pressable>
      </View>
    );
  }

  if (seller.status === "REJECTED") {
    return (
      <View style={styles.center}>
        <Text style={styles.badgeRejected}>NOT APPROVED</Text>
        <Text style={styles.title}>Application not approved</Text>
        <Text style={styles.reason}>{seller.rejection_reason ?? "No reason was given."}</Text>
        <Text style={styles.sub}>Contact support at support@vastrio.in to discuss your application.</Text>
      </View>
    );
  }

  const activeProducts = (products.data ?? []).filter((p) => p.is_active).length;
  const lowStock = (inventory.data ?? []).filter((r) => r.low_stock && r.product_active).length;
  const outOfStock = (inventory.data ?? []).filter((r) => r.stock_qty === 0 && r.product_active).length;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={profile.isRefetching || products.isRefetching}
          onRefresh={() => { profile.refetch(); products.refetch(); inventory.refetch(); }}
          tintColor={colors.accent}
        />
      }
    >
      <Text style={styles.badgeOk}>APPROVED SELLER</Text>
      <Text style={styles.title}>{seller.shop_name}</Text>
      <Text style={styles.sub}>{seller.business_name}</Text>

      <View style={styles.stats}>
        <Stat label="Active products" value={activeProducts} />
        <Stat label="Low stock" value={lowStock} warn={lowStock > 0} />
        <Stat label="Out of stock" value={outOfStock} warn={outOfStock > 0} />
      </View>

      <Text style={styles.section}>Quick actions</Text>
      <Action label="+ Add a new product" onPress={() => router.push("/seller/product/new")} />
      <Action label="Manage inventory" onPress={() => router.push("/seller/inventory")} />
      <Action label="Edit shop profile" onPress={() => router.push("/seller/shop")} />
      <Action label="Log out" onPress={() => useAuthStore.getState().logout().then(() => router.replace("/"))} danger />
    </ScrollView>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, warn && { color: colors.gold }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Action({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <Text style={[styles.actionText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  loader: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, padding: 24, paddingTop: 80 },
  error: { color: colors.danger, padding: 24, paddingTop: 80, backgroundColor: colors.bg, flex: 1 },
  badgePending: { color: colors.gold, fontWeight: "800", fontSize: 12, letterSpacing: 1.2, marginBottom: 12 },
  badgeRejected: { color: colors.danger, fontWeight: "800", fontSize: 12, letterSpacing: 1.2, marginBottom: 12 },
  badgeOk: { color: colors.success, fontWeight: "800", fontSize: 12, letterSpacing: 1.2, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text },
  sub: { fontSize: 14, color: colors.muted, lineHeight: 21, marginTop: 8 },
  reason: { fontSize: 14, color: colors.danger, marginTop: 12, lineHeight: 20 },
  ghost: { marginTop: 24, padding: 14, borderRadius: 10, borderWidth: 1.5, borderColor: colors.accent, alignItems: "center" },
  ghostText: { color: colors.accent, fontWeight: "700" },
  stats: { flexDirection: "row", gap: 10, marginTop: 24 },
  stat: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14 },
  statValue: { fontSize: 24, fontWeight: "900", color: colors.text },
  statLabel: { fontSize: 11, color: colors.muted, marginTop: 4 },
  section: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginTop: 28, marginBottom: 10 },
  action: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, marginBottom: 10 },
  actionText: { color: colors.text, fontWeight: "600", fontSize: 15 },
});
