import React from "react";
import { View, Text, Pressable, FlatList, ActivityIndicator, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { customerApi, Category } from "@/customer/api";
import { colors } from "@/utils/theme";

export default function CategoriesScreen() {
  const categories = useQuery({ queryKey: ["categories"], queryFn: customerApi.categories });

  if (categories.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  return (
    <FlatList
      data={categories.data ?? []}
      keyExtractor={(c) => c.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={<Text style={styles.title}>Shop by Category</Text>}
      renderItem={({ item }) => <CategoryTile category={item} />}
    />
  );
}

function CategoryTile({ category }: { category: Category }) {
  return (
    <Pressable style={styles.tile} onPress={() => router.push({ pathname: "/home", params: { category: category.slug } })}>
      <Text style={styles.tileName}>{category.name}</Text>
      <Text style={styles.tileArrow}>→</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, backgroundColor: colors.bg, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text, marginBottom: 20 },
  tile: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 20, marginBottom: 12 },
  tileName: { fontSize: 17, fontWeight: "700", color: colors.text },
  tileArrow: { fontSize: 18, color: colors.accent },
});
