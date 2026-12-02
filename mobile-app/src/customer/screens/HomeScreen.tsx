import React, { useMemo, useState } from "react";
import { View, Text, TextInput, FlatList, ScrollView, Pressable, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { customerApi, ProductPage, ProductSummary } from "@/customer/api";
import ProductCard from "@/customer/components/ProductCard";
import { colors } from "@/utils/theme";

const SORTS: { label: string; value: "newest" | "price_asc" | "price_desc" }[] = [
  { label: "Newest", value: "newest" },
  { label: "Price ↑", value: "price_asc" },
  { label: "Price ↓", value: "price_desc" },
];
const SIZES = ["S", "M", "L", "XL"];

export default function HomeScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [size, setSize] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<string | undefined>(params.category);

  const term = search.trim();
  const isSearching = term.length >= 2;

  const categories = useQuery({ queryKey: ["categories"], queryFn: customerApi.categories });

  const products = useInfiniteQuery<ProductPage>({
    queryKey: ["products", { term: isSearching ? term : "", category, size, sort }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      isSearching
        ? customerApi.search(term, pageParam as number)
        : customerApi.products({ category, size, sort, page: pageParam as number }),
    getNextPageParam: (last) =>
      last.page * last.page_size < last.total ? last.page + 1 : undefined,
  });

  const items: ProductSummary[] = useMemo(
    () => products.data?.pages.flatMap((p) => p.items) ?? [],
    [products.data]
  );

  const header = (
    <View>
      <TextInput
        style={styles.search}
        placeholder="Search dresses, shoes, bags…"
        placeholderTextColor={colors.faint}
        value={search}
        onChangeText={setSearch}
        returnKeyType="search"
      />

      <Text style={styles.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
        <Chip label="All" active={!category} onPress={() => setCategory(undefined)} />
        {categories.data?.map((c) => (
          <Chip key={c.id} label={c.name} active={category === c.slug} onPress={() => setCategory(c.slug)} />
        ))}
      </ScrollView>

      {!isSearching && (
        <>
          <Text style={styles.label}>Sort</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
            {SORTS.map((s) => (
              <Chip key={s.value} label={s.label} active={sort === s.value} onPress={() => setSort(s.value)} />
            ))}
          </ScrollView>

          <Text style={styles.label}>Size</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row}>
            <Chip label="Any" active={!size} onPress={() => setSize(undefined)} />
            {SIZES.map((s) => (
              <Chip key={s} label={s} active={size === s} onPress={() => setSize(s)} />
            ))}
          </ScrollView>
        </>
      )}

      {isSearching && (
        <Text style={styles.resultCount}>
          {products.data ? `${products.data.pages[0]?.total ?? 0} results for "${term}"` : "Searching…"}
        </Text>
      )}
    </View>
  );

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      numColumns={2}
      renderItem={({ item }) => <ProductCard product={item} />}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      columnWrapperStyle={styles.columns}
      onEndReached={() => {
        if (products.hasNextPage && !products.isFetchingNextPage) products.fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      refreshControl={
        <RefreshControl
          refreshing={products.isRefetching && !products.isFetchingNextPage}
          onRefresh={() => { void products.refetch(); }}
          tintColor={colors.accent}
        />
      }
      ListEmptyComponent={
        products.isLoading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
        ) : (
          <Text style={styles.empty}>No products match your filters.</Text>
        )
      }
      ListFooterComponent={products.isFetchingNextPage ? <ActivityIndicator color={colors.accent} /> : undefined}
    />
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingTop: 60, paddingBottom: 32, backgroundColor: colors.bg, flexGrow: 1 },
  columns: { justifyContent: "space-between" },
  search: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 15, color: colors.text, marginHorizontal: 6, marginBottom: 12 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginHorizontal: 6, marginTop: 8, marginBottom: 6 },
  row: { paddingHorizontal: 6, marginBottom: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100, borderWidth: 1, borderColor: colors.border, marginRight: 8, backgroundColor: colors.card },
  chipActive: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  chipText: { fontSize: 13, color: colors.muted, fontWeight: "600" },
  chipTextActive: { color: colors.accent },
  resultCount: { color: colors.muted, fontSize: 13, marginHorizontal: 6, marginVertical: 8 },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
});
