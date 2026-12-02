import React, { useMemo, useState } from "react";
import { View, Text, Image, ScrollView, Pressable, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerApi, Variant } from "@/customer/api";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const product = useQuery({ queryKey: ["product", id], queryFn: () => customerApi.product(id!), enabled: !!id });
  const wishlist = useQuery({ queryKey: ["wishlist"], queryFn: customerApi.wishlist });

  const sizes = useMemo(() => unique(product.data?.variants.map((v) => v.size) ?? []), [product.data]);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  const size = selectedSize ?? sizes[0] ?? null;
  const colorsForSize = useMemo(
    () => (product.data?.variants ?? []).filter((v) => v.size === size).map((v) => v.color),
    [product.data, size]
  );
  const color = selectedColor && colorsForSize.includes(selectedColor) ? selectedColor : colorsForSize[0] ?? null;

  const variant: Variant | undefined = product.data?.variants.find((v) => v.size === size && v.color === color);
  const inWishlist = !!variant && (wishlist.data ?? []).some((w) => w.variant_id === variant.id);

  const toggleWishlist = useMutation({
    mutationFn: async () => {
      if (!variant) return;
      if (inWishlist) await customerApi.removeFromWishlist(variant.id);
      else await customerApi.addToWishlist(variant.id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    onError: (err) => Alert.alert("Wishlist", getErrorMessage(err)),
  });

  if (product.isLoading) {
    return <ActivityIndicator color={colors.accent} style={styles.loader} />;
  }
  if (product.isError || !product.data) {
    return <Text style={styles.error}>{getErrorMessage(product.error, "Product not available.")}</Text>;
  }

  const p = product.data;
  const stockLeft = variant?.stock_qty ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: p.name, headerShown: true, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text }} />
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.imageWrap}>
          {p.image_urls[0] ? (
            <Image source={{ uri: p.image_urls[0] }} style={styles.image} resizeMode="cover" />
          ) : (
            <Text style={styles.placeholder}>{p.name.charAt(0)}</Text>
          )}
        </View>

        <Text style={styles.name}>{p.name}</Text>
        <Text style={styles.price}>₹{p.price.toLocaleString("en-IN")}</Text>
        <Text style={styles.description}>{p.description}</Text>

        <Text style={styles.label}>Size</Text>
        <View style={styles.options}>
          {sizes.map((s) => {
            const hasStock = (product.data?.variants ?? []).some((v) => v.size === s && v.stock_qty > 0);
            return (
              <Option key={s} label={s} active={size === s} disabled={!hasStock} onPress={() => { setSelectedSize(s); setSelectedColor(null); }} />
            );
          })}
        </View>

        <Text style={styles.label}>Color</Text>
        <View style={styles.options}>
          {colorsForSize.map((c) => {
            const v = (product.data?.variants ?? []).find((x) => x.size === size && x.color === c);
            return (
              <Option key={c} label={c} active={color === c} disabled={(v?.stock_qty ?? 0) === 0} onPress={() => setSelectedColor(c)} />
            );
          })}
        </View>

        <Text style={[styles.stock, stockLeft === 0 ? styles.stockOut : stockLeft <= 3 ? styles.stockLow : styles.stockOk]}>
          {!variant ? "Select a size and color" : stockLeft === 0 ? "Out of stock" : stockLeft <= 3 ? `Only ${stockLeft} left` : "In stock"}
        </Text>

        <Pressable
          style={[styles.wishBtn, inWishlist && styles.wishBtnActive, (!variant || toggleWishlist.isPending) && styles.disabled]}
          disabled={!variant || toggleWishlist.isPending}
          onPress={() => toggleWishlist.mutate()}
        >
          <Text style={[styles.wishText, inWishlist && styles.wishTextActive]}>
            {inWishlist ? "♥ Saved to wishlist" : "♡ Add to wishlist"}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

function Option({ label, active, disabled, onPress }: { label: string; active: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.option, active && styles.optionActive, disabled && styles.optionDisabled]}
    >
      <Text style={[styles.optionText, active && styles.optionTextActive, disabled && styles.optionTextDisabled]}>{label}</Text>
    </Pressable>
  );
}

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  loader: { flex: 1, backgroundColor: colors.bg, marginTop: 80 },
  error: { color: colors.danger, padding: 24, backgroundColor: colors.bg, flex: 1 },
  imageWrap: { height: 320, borderRadius: 14, backgroundColor: colors.cardAlt, alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 20 },
  image: { width: "100%", height: "100%" },
  placeholder: { fontSize: 80, fontWeight: "900", color: colors.gold },
  name: { fontSize: 22, fontWeight: "800", color: colors.text },
  price: { fontSize: 20, fontWeight: "800", color: colors.gold, marginTop: 6 },
  description: { fontSize: 14, color: colors.muted, lineHeight: 21, marginTop: 14, marginBottom: 8 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginTop: 18, marginBottom: 10 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: { minWidth: 52, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center" },
  optionActive: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  optionDisabled: { opacity: 0.35 },
  optionText: { color: colors.muted, fontWeight: "600" },
  optionTextActive: { color: colors.accent },
  optionTextDisabled: { textDecorationLine: "line-through" },
  stock: { marginTop: 16, fontSize: 14, fontWeight: "700" },
  stockOk: { color: colors.success },
  stockLow: { color: colors.gold },
  stockOut: { color: colors.danger },
  wishBtn: { marginTop: 24, padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: colors.accent, alignItems: "center" },
  wishBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  wishText: { color: colors.accent, fontWeight: "700", fontSize: 15 },
  wishTextActive: { color: "#fff" },
  disabled: { opacity: 0.5 },
});
