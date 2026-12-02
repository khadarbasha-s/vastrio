import React from "react";
import { View, Text, Pressable, Image, FlatList, ActivityIndicator, Alert, StyleSheet, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerApi, WishlistItem } from "@/customer/api";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

export default function WishlistScreen() {
  const queryClient = useQueryClient();
  const wishlist = useQuery({ queryKey: ["wishlist"], queryFn: customerApi.wishlist });

  const remove = useMutation({
    mutationFn: (variantId: string) => customerApi.removeFromWishlist(variantId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    onError: (err) => Alert.alert("Wishlist", getErrorMessage(err)),
  });

  if (wishlist.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  return (
    <FlatList
      data={wishlist.data ?? []}
      keyExtractor={(i) => i.variant_id}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={wishlist.isRefetching} onRefresh={() => { void wishlist.refetch(); }} tintColor={colors.accent} />}
      ListHeaderComponent={<Text style={styles.title}>Wishlist</Text>}
      ListEmptyComponent={<Text style={styles.empty}>Your wishlist is empty. Tap ♡ on any product to save it.</Text>}
      renderItem={({ item }) => (
        <WishlistRow item={item} onRemove={() => remove.mutate(item.variant_id)} />
      )}
    />
  );
}

function WishlistRow({ item, onRemove }: { item: WishlistItem; onRemove: () => void }) {
  return (
    <Pressable style={styles.row} onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.product_id } })}>
      <View style={styles.thumb}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.thumbImg} />
        ) : (
          <Text style={styles.thumbText}>{item.product_name.charAt(0)}</Text>
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{item.product_name}</Text>
        <Text style={styles.meta}>{item.size} · {item.color}</Text>
        <Text style={styles.price}>₹{item.price.toLocaleString("en-IN")}</Text>
        <Text style={item.in_stock ? styles.inStock : styles.outStock}>{item.in_stock ? "In stock" : "Out of stock"}</Text>
      </View>
      <Pressable onPress={onRemove} hitSlop={10}>
        <Text style={styles.remove}>✕</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, backgroundColor: colors.bg, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text, marginBottom: 20 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 60, lineHeight: 22 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, marginBottom: 12 },
  thumb: { width: 72, height: 88, borderRadius: 10, backgroundColor: colors.cardAlt, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  thumbImg: { width: "100%", height: "100%" },
  thumbText: { fontSize: 28, fontWeight: "900", color: colors.gold },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  price: { fontSize: 15, fontWeight: "800", color: colors.gold, marginTop: 4 },
  inStock: { fontSize: 12, color: colors.success, marginTop: 2 },
  outStock: { fontSize: 12, color: colors.danger, marginTop: 2 },
  remove: { fontSize: 16, color: colors.muted, padding: 6 },
});
