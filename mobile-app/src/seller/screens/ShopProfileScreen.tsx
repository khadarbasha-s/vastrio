import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi } from "@/seller/api";
import FormField from "@/components/FormField";
import { useAuthStore } from "@/store/authStore";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

export default function ShopProfileScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ["seller-profile"], queryFn: sellerApi.profile });

  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");

  useEffect(() => {
    if (profile.data) {
      const p = profile.data;
      setShopName(p.shop_name);
      setDescription(p.shop_description);
      setAddress(p.address_line1);
      setCity(p.city);
      setState(p.state);
      setPincode(p.pincode);
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: () =>
      sellerApi.updateProfile({
        shop_name: shopName.trim(),
        shop_description: description.trim(),
        address_line1: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller-profile"] });
      Alert.alert("Saved", "Your shop profile is updated.");
    },
    onError: (err) => Alert.alert("Could not save", getErrorMessage(err)),
  });

  const logout = async () => {
    await useAuthStore.getState().logout();
    router.replace("/");
  };

  if (profile.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;
  if (!profile.data) return <Text style={styles.error}>Could not load your shop profile.</Text>;

  const p = profile.data;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Shop profile</Text>

      <View style={styles.legal}>
        <Text style={styles.legalLabel}>Registered business</Text>
        <Text style={styles.legalValue}>{p.business_name}</Text>
        <Text style={styles.legalLabel}>GST</Text>
        <Text style={styles.legalValue}>{p.gst_number ?? "Not provided"}</Text>
        <Text style={styles.legalLabel}>PAN</Text>
        <Text style={styles.legalValue}>{p.pan_number ?? "Not provided"}</Text>
        <Text style={styles.hint}>Business and tax details are locked after approval. Contact support to change them.</Text>
      </View>

      <FormField label="Shop name" value={shopName} onChangeText={setShopName} />
      <FormField label="Shop description" value={description} onChangeText={setDescription} multiline />
      <FormField label="Address" value={address} onChangeText={setAddress} />
      <FormField label="City" value={city} onChangeText={setCity} />
      <FormField label="State" value={state} onChangeText={setState} />
      <FormField label="Pincode" value={pincode} onChangeText={setPincode} keyboardType="number-pad" />

      <Pressable style={[styles.primary, save.isPending && styles.disabled]} onPress={() => save.mutate()} disabled={save.isPending}>
        <Text style={styles.primaryText}>{save.isPending ? "Saving…" : "Save changes"}</Text>
      </Pressable>

      <Pressable style={styles.logout} onPress={logout}>
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  loader: { flex: 1, backgroundColor: colors.bg },
  error: { color: colors.danger, padding: 24, paddingTop: 80, backgroundColor: colors.bg, flex: 1 },
  title: { fontSize: 24, fontWeight: "900", color: colors.text, marginBottom: 16 },
  legal: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 20 },
  legalLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginTop: 8 },
  legalValue: { fontSize: 15, color: colors.text, marginTop: 2 },
  hint: { fontSize: 12, color: colors.faint, marginTop: 12, lineHeight: 17 },
  primary: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.6 },
  logout: { marginTop: 28, padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger, alignItems: "center" },
  logoutText: { color: colors.danger, fontWeight: "700", fontSize: 15 },
});
