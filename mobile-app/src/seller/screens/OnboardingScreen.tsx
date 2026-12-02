import React, { useState } from "react";
import { ScrollView, Text, Pressable, Alert, StyleSheet } from "react-native";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { sellerApi, SellerRegisterInput } from "@/seller/api";
import FormField from "@/components/FormField";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

const EMPTY: SellerRegisterInput = {
  business_name: "", shop_name: "", shop_description: "", gst_number: "", pan_number: "",
  address_line1: "", city: "", state: "", pincode: "",
};

export default function OnboardingScreen() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SellerRegisterInput>(EMPTY);
  const set = (k: keyof SellerRegisterInput) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = useMutation({
    mutationFn: () =>
      sellerApi.register({
        ...form,
        gst_number: form.gst_number?.trim() || undefined,
        pan_number: form.pan_number?.trim() || undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["seller-profile"] }),
    onError: (err) => Alert.alert("Could not submit", getErrorMessage(err)),
  });

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Become a seller</Text>
      <Text style={styles.sub}>
        Tell us about your business. An admin reviews your details before you can list products.
      </Text>

      <Text style={styles.section}>Business details</Text>
      <FormField label="Business name *" value={form.business_name} onChangeText={set("business_name")} />
      <FormField label="GST number (optional)" value={form.gst_number ?? ""} onChangeText={set("gst_number")} autoCapitalize="characters" placeholder="36ABCDE1234F1Z5" />
      <FormField label="PAN number (optional)" value={form.pan_number ?? ""} onChangeText={set("pan_number")} autoCapitalize="characters" placeholder="ABCDE1234F" />

      <Text style={styles.section}>Shop</Text>
      <FormField label="Shop name *" value={form.shop_name} onChangeText={set("shop_name")} />
      <FormField label="Shop description" value={form.shop_description} onChangeText={set("shop_description")} multiline />

      <Text style={styles.section}>Business address</Text>
      <FormField label="Address *" value={form.address_line1} onChangeText={set("address_line1")} />
      <FormField label="City *" value={form.city} onChangeText={set("city")} />
      <FormField label="State *" value={form.state} onChangeText={set("state")} />
      <FormField label="Pincode *" value={form.pincode} onChangeText={set("pincode")} keyboardType="number-pad" />

      <Pressable style={[styles.primary, submit.isPending && styles.disabled]} onPress={() => submit.mutate()} disabled={submit.isPending}>
        <Text style={styles.primaryText}>{submit.isPending ? "Submitting…" : "Submit for approval"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text },
  sub: { fontSize: 14, color: colors.muted, lineHeight: 21, marginTop: 6, marginBottom: 20 },
  section: { fontSize: 13, fontWeight: "700", color: colors.accent, marginTop: 8, marginBottom: 12 },
  primary: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.6 },
});
