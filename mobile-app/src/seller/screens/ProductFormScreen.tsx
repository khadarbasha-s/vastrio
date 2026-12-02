import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Image, Pressable, ScrollView, Alert, ActivityIndicator, Switch, StyleSheet } from "react-native";
import { router, useLocalSearchParams, Stack } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi, GST_RATES, GstRate, ProductDetailsInput, ProductInput } from "@/seller/api";
import { customerApi } from "@/customer/api";
import FormField from "@/components/FormField";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

const MAX_IMAGES = 6;
const HSN_RE = /^\d{4,8}$/;

type NewVariant = { size: string; color: string; stock: string };

export default function ProductFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === "new";
  const queryClient = useQueryClient();

  const categories = useQuery({ queryKey: ["categories"], queryFn: customerApi.categories });
  const product = useQuery({
    queryKey: ["seller-product", id],
    queryFn: () => sellerApi.product(id!),
    enabled: !isNew,
  });

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [mrp, setMrp] = useState("");
  const [price, setPrice] = useState("");
  const [gst, setGst] = useState<GstRate | null>(null);
  const [hsn, setHsn] = useState("");
  const [material, setMaterial] = useState("");
  const [care, setCare] = useState("");
  const [dispatchDays, setDispatchDays] = useState("3");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [newVariants, setNewVariants] = useState<NewVariant[]>([]);
  const [vSize, setVSize] = useState("");
  const [vColor, setVColor] = useState("");
  const [vStock, setVStock] = useState("");

  useEffect(() => {
    if (product.data) {
      const p = product.data;
      setName(p.name);
      setBrand(p.brand ?? "");
      setDescription(p.description);
      setCategoryId(p.category_id);
      setMrp(p.mrp != null ? String(p.mrp) : "");
      setPrice(String(p.price));
      setGst(p.gst_rate);
      setHsn(p.hsn_code ?? "");
      setMaterial(p.material ?? "");
      setCare(p.care_instructions ?? "");
      setDispatchDays(String(p.dispatch_days ?? 3));
      setImageUrls(p.image_urls);
      setIsActive(p.is_active);
    }
  }, [product.data]);

  useEffect(() => {
    if (isNew && !categoryId && categories.data?.length) setCategoryId(categories.data[0].id);
  }, [isNew, categories.data, categoryId]);

  const mrpNum = Number(mrp);
  const priceNum = Number(price);
  const dispatchNum = Number(dispatchDays);
  const discount = useMemo(
    () => (mrpNum > 0 && priceNum > 0 && priceNum <= mrpNum ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : null),
    [mrpNum, priceNum]
  );
  const priceTooHigh = mrpNum > 0 && priceNum > mrpNum;

  const pickImages = async () => {
    const remaining = MAX_IMAGES - imageUrls.length;
    if (remaining <= 0) return Alert.alert("Photo limit", `You can add up to ${MAX_IMAGES} photos.`);

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow photo access to add product images.");

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.canceled) return;

    setUploading(true);
    try {
      const urls: string[] = [];
      for (const asset of result.assets) {
        urls.push(await sellerApi.uploadProductImage(asset));
      }
      setImageUrls((list) => [...list, ...urls]);
    } catch (err) {
      Alert.alert("Upload failed", getErrorMessage(err, "Could not upload the photo. Try a smaller image."));
    } finally {
      setUploading(false);
    }
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["seller-products"] });
    queryClient.invalidateQueries({ queryKey: ["seller-inventory"] });
    if (!isNew) queryClient.invalidateQueries({ queryKey: ["seller-product", id] });
  };

  const details = (): ProductDetailsInput => ({
    name: name.trim(),
    brand: brand.trim(),
    description: description.trim(),
    category_id: categoryId!,
    mrp: mrpNum,
    price: priceNum,
    gst_rate: gst!,
    hsn_code: hsn.trim(),
    material: material.trim(),
    care_instructions: care.trim(),
    dispatch_days: dispatchNum,
    image_urls: imageUrls,
  });

  const save = useMutation({
    mutationFn: () => {
      if (isNew) {
        const body: ProductInput = {
          ...details(),
          variants: newVariants.map((v) => ({ size: v.size, color: v.color, stock_qty: Number(v.stock) })),
        };
        return sellerApi.createProduct(body);
      }
      return sellerApi.updateProduct(id!, { ...details(), is_active: isActive });
    },
    onSuccess: () => {
      invalidate();
      router.back();
    },
    onError: (err) => Alert.alert("Could not save", getErrorMessage(err)),
  });

  const addVariantExisting = useMutation({
    mutationFn: () => sellerApi.addVariant(id!, { size: vSize.trim(), color: vColor.trim(), stock_qty: Number(vStock) }),
    onSuccess: () => {
      setVSize(""); setVColor(""); setVStock("");
      invalidate();
    },
    onError: (err) => Alert.alert("Could not add variant", getErrorMessage(err)),
  });

  const deactivate = useMutation({
    mutationFn: () => sellerApi.deactivateProduct(id!),
    onSuccess: () => { invalidate(); router.back(); },
    onError: (err) => Alert.alert("Could not hide product", getErrorMessage(err)),
  });

  function addNewVariant() {
    if (!vSize.trim() || !vColor.trim() || !/^\d+$/.test(vStock.trim())) {
      Alert.alert("Check the variant", "Enter a size, a color and a whole-number stock quantity.");
      return;
    }
    const dup = newVariants.some((v) => v.size.toLowerCase() === vSize.trim().toLowerCase() && v.color.toLowerCase() === vColor.trim().toLowerCase());
    if (dup) return Alert.alert("Duplicate", "That size and color is already added.");
    setNewVariants((list) => [...list, { size: vSize.trim(), color: vColor.trim(), stock: vStock.trim() }]);
    setVSize(""); setVColor(""); setVStock("");
  }

  function confirmHide() {
    Alert.alert("Hide product", "Customers will no longer see this product. You can re-activate it later.", [
      { text: "Cancel", style: "cancel" },
      { text: "Hide", style: "destructive", onPress: () => deactivate.mutate() },
    ]);
  }

  if (!isNew && product.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  const canSave =
    name.trim().length >= 2 &&
    brand.trim().length >= 2 &&
    !!categoryId &&
    mrpNum > 0 &&
    priceNum > 0 &&
    !priceTooHigh &&
    gst !== null &&
    HSN_RE.test(hsn.trim()) &&
    material.trim().length >= 2 &&
    dispatchNum >= 1 && dispatchNum <= 30 &&
    imageUrls.length >= 1 &&
    !uploading &&
    (!isNew || newVariants.length > 0) &&
    !save.isPending;

  return (
    <>
      <Stack.Screen options={{ title: isNew ? "New product" : "Edit product", headerShown: true, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text }} />
      <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        <Section title="Photos">
          <Text style={styles.hint}>Add 1 to {MAX_IMAGES} photos. The first photo is the cover image.</Text>
          <View style={styles.photoGrid}>
            {imageUrls.map((url, i) => (
              <View key={url} style={styles.photoWrap}>
                <Image source={{ uri: url }} style={styles.photo} />
                <Pressable style={styles.photoRemove} onPress={() => setImageUrls((l) => l.filter((_, idx) => idx !== i))}>
                  <Text style={styles.photoRemoveText}>✕</Text>
                </Pressable>
                {i === 0 && <Text style={styles.cover}>COVER</Text>}
              </View>
            ))}
            {imageUrls.length < MAX_IMAGES && (
              <Pressable style={[styles.addPhoto, uploading && styles.disabled]} onPress={pickImages} disabled={uploading}>
                {uploading ? <ActivityIndicator color={colors.accent} /> : <Text style={styles.addPhotoText}>+ Photo</Text>}
              </Pressable>
            )}
          </View>
        </Section>

        <Section title="Basics">
          <FormField label="Product name *" value={name} onChangeText={setName} />
          <FormField label="Brand *" value={brand} onChangeText={setBrand} />
          <FormField label="Description" value={description} onChangeText={setDescription} multiline />
          <Text style={styles.label}>Category *</Text>
          <View style={styles.chips}>
            {categories.data?.map((c) => (
              <Chip key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
            ))}
          </View>
        </Section>

        <Section title="Pricing">
          <View style={styles.row2}>
            <View style={styles.half}><FormField label="MRP (₹) *" value={mrp} onChangeText={setMrp} keyboardType="decimal-pad" /></View>
            <View style={styles.half}><FormField label="Selling price (₹) *" value={price} onChangeText={setPrice} keyboardType="decimal-pad" /></View>
          </View>
          {priceTooHigh && <Text style={styles.error}>Selling price cannot be more than MRP.</Text>}
          {discount !== null && <Text style={styles.hint}>Customers see {discount}% off the MRP.</Text>}
          <Text style={styles.hint}>MRP is the maximum retail price including GST.</Text>
        </Section>

        <Section title="Tax & compliance">
          <Text style={styles.label}>GST rate *</Text>
          <View style={styles.chips}>
            {GST_RATES.map((r) => (
              <Chip key={r} label={`${r}%`} active={gst === r} onPress={() => setGst(r)} />
            ))}
          </View>
          <FormField label="HSN code * (4–8 digits)" value={hsn} onChangeText={setHsn} keyboardType="number-pad" placeholder="6109" />
        </Section>

        <Section title="Product details">
          <FormField label="Material / fabric *" value={material} onChangeText={setMaterial} placeholder="100% Cotton" />
          <FormField label="Care instructions" value={care} onChangeText={setCare} multiline placeholder="Machine wash cold, do not bleach" />
          <FormField label="Dispatch time (days, 1–30) *" value={dispatchDays} onChangeText={setDispatchDays} keyboardType="number-pad" />
        </Section>

        <Section title="Variants">
          {isNew ? (
            <>
              {newVariants.map((v, i) => (
                <View key={`${v.size}-${v.color}-${i}`} style={styles.variantRow}>
                  <Text style={styles.variantText}>{v.size} · {v.color} · {v.stock} in stock</Text>
                  <Pressable onPress={() => setNewVariants((list) => list.filter((_, idx) => idx !== i))}>
                    <Text style={styles.remove}>Remove</Text>
                  </Pressable>
                </View>
              ))}
              <VariantInputs size={vSize} color={vColor} stock={vStock} setSize={setVSize} setColor={setVColor} setStock={setVStock} onAdd={addNewVariant} />
            </>
          ) : (
            <>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Visible to customers</Text>
                <Switch value={isActive} onValueChange={setIsActive} trackColor={{ true: colors.primary, false: colors.border }} />
              </View>
              {product.data?.variants.map((v) => (
                <View key={v.id} style={styles.variantRow}>
                  <Text style={styles.variantText}>{v.size} · {v.color} · {v.stock_qty} in stock</Text>
                </View>
              ))}
              <Text style={styles.hint}>Adjust stock levels from the Inventory tab.</Text>
              <VariantInputs size={vSize} color={vColor} stock={vStock} setSize={setVSize} setColor={setVColor} setStock={setVStock}
                addLabel={addVariantExisting.isPending ? "Adding…" : "Add variant"}
                onAdd={() => {
                  if (!vSize.trim() || !vColor.trim() || !/^\d+$/.test(vStock.trim())) {
                    Alert.alert("Check the variant", "Enter a size, a color and a whole-number stock quantity.");
                    return;
                  }
                  addVariantExisting.mutate();
                }}
              />
            </>
          )}
        </Section>

        <Pressable style={[styles.primary, !canSave && styles.disabled]} onPress={() => save.mutate()} disabled={!canSave}>
          <Text style={styles.primaryText}>{save.isPending ? "Saving…" : isNew ? "Create product" : "Save changes"}</Text>
        </Pressable>

        {!isNew && (
          <Pressable style={styles.danger} onPress={confirmHide} disabled={deactivate.isPending}>
            <Text style={styles.dangerText}>Hide product from customers</Text>
          </Pressable>
        )}
      </ScrollView>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function VariantInputs({
  size, color, stock, setSize, setColor, setStock, onAdd, addLabel = "Add variant",
}: {
  size: string; color: string; stock: string;
  setSize: (v: string) => void; setColor: (v: string) => void; setStock: (v: string) => void;
  onAdd: () => void; addLabel?: string;
}) {
  return (
    <View style={styles.variantBox}>
      <View style={styles.row3}>
        <View style={styles.third}><FormField label="Size" value={size} onChangeText={setSize} placeholder="M" /></View>
        <View style={styles.third}><FormField label="Color" value={color} onChangeText={setColor} placeholder="Black" /></View>
        <View style={styles.third}><FormField label="Stock" value={stock} onChangeText={setStock} keyboardType="number-pad" placeholder="0" /></View>
      </View>
      <Pressable style={styles.ghost} onPress={onAdd}>
        <Text style={styles.ghostText}>{addLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48 },
  loader: { flex: 1, backgroundColor: colors.bg },
  section: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: "800", color: colors.accent, marginBottom: 12, letterSpacing: 0.5 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginBottom: 8 },
  hint: { fontSize: 12, color: colors.faint, marginBottom: 10, lineHeight: 17 },
  error: { fontSize: 13, color: colors.danger, marginBottom: 8, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  chipActive: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  chipText: { color: colors.muted, fontWeight: "600", fontSize: 13 },
  chipTextActive: { color: colors.accent },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  row3: { flexDirection: "row", gap: 8 },
  third: { flex: 1 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photoWrap: { width: 96, height: 120, borderRadius: 10, overflow: "hidden", backgroundColor: colors.cardAlt },
  photo: { width: "100%", height: "100%" },
  photoRemove: { position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(12,9,23,0.8)", alignItems: "center", justifyContent: "center" },
  photoRemoveText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  cover: { position: "absolute", bottom: 6, left: 6, fontSize: 10, fontWeight: "800", color: colors.gold, backgroundColor: "rgba(12,9,23,0.8)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  addPhoto: { width: 96, height: 120, borderRadius: 10, borderWidth: 1.5, borderColor: colors.accent, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
  addPhotoText: { color: colors.accent, fontWeight: "700" },
  variantRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.bg, borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  variantText: { color: colors.text, fontSize: 14 },
  remove: { color: colors.danger, fontWeight: "600" },
  variantBox: { marginTop: 4 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.bg, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  switchLabel: { color: colors.text, fontSize: 15, fontWeight: "600" },
  ghost: { padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: colors.accent, alignItems: "center" },
  ghostText: { color: colors.accent, fontWeight: "700" },
  primary: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: "center", marginTop: 4 },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.5 },
  danger: { marginTop: 12, padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger, alignItems: "center" },
  dangerText: { color: colors.danger, fontWeight: "700" },
});
