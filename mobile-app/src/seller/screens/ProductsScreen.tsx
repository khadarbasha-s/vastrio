import React from "react";
import { View, Text, Pressable, FlatList, ActivityIndicator, StyleSheet, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { sellerApi, SellerProduct } from "@/seller/api";
import { colors } from "@/utils/theme";

export default function ProductsScreen() {
  const products = useQuery({ queryKey: ["seller-products"], queryFn: sellerApi.products });

  if (products.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={products.data ?? []}
      keyExtractor={(p) => p.id}
      refreshControl={<RefreshControl refreshing={products.isRefetching} onRefresh={() => { void products.refetch(); }} tintColor={colors.accent} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>My products</Text>
          <Pressable style={styles.addBtn} onPress={() => router.push("/seller/product/new")}>
            <Text style={styles.addText}>+ Add</Text>
          </Pressable>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No products yet. Tap “+ Add” to list your first product.</Text>}
      renderItem={({ item }) => <ProductRow product={item} />}
    />
  );
}

function ProductRow({ product }: { product: SellerProduct }) {
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock_qty, 0);
  return (
    <Pressable style={styles.card} onPress={() => router.push({ pathname: "/seller/product/[id]", params: { id: product.id } })}>
      <View style={styles.cardTop}>
        <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
        <Text style={product.is_active ? styles.live : styles.hidden}>{product.is_active ? "LIVE" : "HIDDEN"}</Text>
      </View>
      <Text style={styles.meta}>
        ₹{product.price.toLocaleString("en-IN")}{product.mrp ? ` (MRP ₹${product.mrp.toLocaleString("en-IN")})` : ""} · {product.variants.length} variants · {totalStock} in stock
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40, flexGrow: 1 },
  loader: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text },
  addBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addText: { color: "#fff", fontWeight: "700" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 60, lineHeight: 22 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 12 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  name: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },
  live: { fontSize: 10, fontWeight: "800", color: colors.success, borderWidth: 1, borderColor: colors.success, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  hidden: { fontSize: 10, fontWeight: "800", color: colors.muted, borderWidth: 1, borderColor: colors.muted, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 8 },
});
