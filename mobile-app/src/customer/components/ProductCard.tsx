import React from "react";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { ProductSummary } from "@/customer/api";
import { colors } from "@/utils/theme";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const image = product.image_urls[0];

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
    >
      <View style={styles.imageWrap}>
        {image ? (
          <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
        ) : (
          <Text style={styles.placeholder}>{product.name.charAt(0)}</Text>
        )}
        {!product.in_stock && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Out of stock</Text>
          </View>
        )}
      </View>
      <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
      <View style={styles.priceRow}>
        <Text style={styles.price}>₹{product.price.toLocaleString("en-IN")}</Text>
        {product.mrp != null && product.mrp > product.price && (
          <Text style={styles.mrp}>₹{product.mrp.toLocaleString("en-IN")}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  imageWrap: { height: 180, backgroundColor: colors.cardAlt, alignItems: "center", justifyContent: "center" },
  image: { width: "100%", height: "100%" },
  placeholder: { fontSize: 48, fontWeight: "900", color: colors.gold },
  badge: { position: "absolute", bottom: 8, left: 8, backgroundColor: "rgba(12,9,23,0.85)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, color: colors.danger, fontWeight: "700" },
  name: { fontSize: 13, color: colors.text, fontWeight: "600", paddingHorizontal: 10, paddingTop: 10, minHeight: 36 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, paddingHorizontal: 10, paddingBottom: 12, paddingTop: 4 },
  price: { fontSize: 15, color: colors.gold, fontWeight: "800" },
  mrp: { fontSize: 12, color: colors.faint, textDecorationLine: "line-through" },
});
