import React from "react";
import { View, Text, Pressable, FlatList, ActivityIndicator, Alert, StyleSheet, RefreshControl } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi, InventoryRow } from "@/seller/api";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

export default function InventoryScreen() {
  const queryClient = useQueryClient();
  const inventory = useQuery({ queryKey: ["seller-inventory"], queryFn: sellerApi.inventory });

  const setStock = useMutation({
    mutationFn: ({ row, qty }: { row: InventoryRow; qty: number }) => sellerApi.setStock(row.product_id, row.variant_id, qty),
    onMutate: async ({ row, qty }) => {
      await queryClient.cancelQueries({ queryKey: ["seller-inventory"] });
      const previous = queryClient.getQueryData<InventoryRow[]>(["seller-inventory"]);
      queryClient.setQueryData<InventoryRow[]>(["seller-inventory"], (rows) =>
        rows?.map((r) => (r.variant_id === row.variant_id ? { ...r, stock_qty: qty, low_stock: qty <= 5 } : r))
      );
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["seller-inventory"], ctx.previous);
      Alert.alert("Could not update stock", getErrorMessage(err));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["seller-inventory"] }),
  });

  if (inventory.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={inventory.data ?? []}
      keyExtractor={(r) => r.variant_id}
      refreshControl={<RefreshControl refreshing={inventory.isRefetching} onRefresh={() => { void inventory.refetch(); }} tintColor={colors.accent} />}
      ListHeaderComponent={<Text style={styles.title}>Inventory</Text>}
      ListEmptyComponent={<Text style={styles.empty}>No variants yet. Add a product to start tracking stock.</Text>}
      renderItem={({ item }) => (
        <View style={[styles.row, item.stock_qty === 0 && styles.rowOut, item.low_stock && item.stock_qty > 0 && styles.rowLow]}>
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {item.product_name}{!item.product_active ? "  (hidden)" : ""}
            </Text>
            <Text style={styles.meta}>{item.size} · {item.color} · {item.sku}</Text>
          </View>
          <View style={styles.stepper}>
            <Step label="−" disabled={item.stock_qty === 0} onPress={() => setStock.mutate({ row: item, qty: Math.max(0, item.stock_qty - 1) })} />
            <Text style={styles.qty}>{item.stock_qty}</Text>
            <Step label="+" onPress={() => setStock.mutate({ row: item, qty: item.stock_qty + 1 })} />
          </View>
        </View>
      )}
    />
  );
}

function Step({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.step, disabled && styles.stepDisabled]}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40, flexGrow: 1 },
  loader: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 24, fontWeight: "900", color: colors.text, marginBottom: 16 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 60, lineHeight: 22 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14, marginBottom: 10 },
  rowLow: { borderColor: colors.gold },
  rowOut: { borderColor: colors.danger },
  info: { flex: 1, marginRight: 10 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  step: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  stepDisabled: { opacity: 0.35 },
  stepText: { color: colors.accent, fontSize: 18, fontWeight: "700" },
  qty: { minWidth: 28, textAlign: "center", color: colors.text, fontWeight: "800", fontSize: 16 },
});
