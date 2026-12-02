import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, FlatList, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Address, customerApi } from "@/customer/api";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

type FormState = {
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

const EMPTY_FORM: FormState = { label: "Home", full_name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", is_default: false };

export default function AddressesScreen() {
  const queryClient = useQueryClient();
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: customerApi.addresses });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["addresses"] });

  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        line2: form.line2.trim() || null,
        full_name: form.full_name.trim(),
        line1: form.line1.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        label: form.label.trim() || "Home",
        phone: form.phone.trim(),
        pincode: form.pincode.trim(),
      };
      return editingId
        ? customerApi.updateAddress(editingId, body)
        : customerApi.createAddress(body);
    },
    onSuccess: () => {
      refresh();
      closeForm();
    },
    onError: (err) => Alert.alert("Could not save address", getErrorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => customerApi.deleteAddress(id),
    onSuccess: refresh,
    onError: (err) => Alert.alert("Could not delete", getErrorMessage(err)),
  });

  const makeDefault = useMutation({
    mutationFn: (a: Address) =>
      customerApi.updateAddress(a.id, {
        label: a.label,
        full_name: a.full_name,
        phone: a.phone,
        line1: a.line1,
        line2: a.line2,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        is_default: true,
      }),
    onSuccess: refresh,
    onError: (err) => Alert.alert("Could not update", getErrorMessage(err)),
  });

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(a: Address) {
    setEditingId(a.id);
    setForm({ ...a, line2: a.line2 ?? "" });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
  }

  function confirmDelete(a: Address) {
    Alert.alert("Delete address", `Remove the ${a.label} address?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove.mutate(a.id) },
    ]);
  }

  if (addresses.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  if (showForm) {
    const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Text style={styles.title}>{editingId ? "Edit address" : "New address"}</Text>
        <Field label="Label (Home, Work…)" value={form.label} onChange={set("label")} />
        <Field label="Full name" value={form.full_name} onChange={set("full_name")} />
        <Field label="Phone (+91…)" value={form.phone} onChange={set("phone")} keyboardType="phone-pad" />
        <Field label="Address line 1" value={form.line1} onChange={set("line1")} />
        <Field label="Address line 2 (optional)" value={form.line2} onChange={set("line2")} />
        <Field label="City" value={form.city} onChange={set("city")} />
        <Field label="State" value={form.state} onChange={set("state")} />
        <Field label="Pincode" value={form.pincode} onChange={set("pincode")} keyboardType="number-pad" />

        <Pressable style={styles.checkRow} onPress={() => setForm((f) => ({ ...f, is_default: !f.is_default }))}>
          <Text style={styles.checkBox}>{form.is_default ? "☑" : "☐"}</Text>
          <Text style={styles.checkLabel}>Set as default address</Text>
        </Pressable>

        <Pressable style={[styles.primary, save.isPending && styles.disabled]} onPress={() => save.mutate()} disabled={save.isPending}>
          <Text style={styles.primaryText}>{save.isPending ? "Saving…" : "Save address"}</Text>
        </Pressable>
        <Pressable style={styles.ghost} onPress={closeForm}>
          <Text style={styles.ghostText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={addresses.data ?? []}
      keyExtractor={(a) => a.id}
      ListHeaderComponent={
        <View style={styles.headerRow}>
          <Text style={styles.title}>Address book</Text>
          <Pressable style={styles.addBtn} onPress={openNew}>
            <Text style={styles.addBtnText}>+ Add</Text>
          </Pressable>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No saved addresses yet.</Text>}
      renderItem={({ item: a }) => (
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardLabel}>{a.label}</Text>
            {a.is_default && <Text style={styles.defaultBadge}>DEFAULT</Text>}
          </View>
          <Text style={styles.cardText}>{a.full_name} · {a.phone}</Text>
          <Text style={styles.cardText}>
            {a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.pincode}
          </Text>
          <View style={styles.actions}>
            <Pressable onPress={() => openEdit(a)}><Text style={styles.link}>Edit</Text></Pressable>
            {!a.is_default && (
              <Pressable onPress={() => makeDefault.mutate(a)}><Text style={styles.link}>Set default</Text></Pressable>
            )}
            <Pressable onPress={() => confirmDelete(a)}><Text style={styles.danger}>Delete</Text></Pressable>
          </View>
        </View>
      )}
    />
  );
}

function Field({
  label, value, onChange, keyboardType,
}: { label: string; value: string; onChange: (v: string) => void; keyboardType?: "phone-pad" | "number-pad" }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={value} onChangeText={onChange} keyboardType={keyboardType} placeholderTextColor={colors.faint} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40, flexGrow: 1 },
  loader: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 24, fontWeight: "900", color: colors.text, marginBottom: 16 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  addBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: "#fff", fontWeight: "700" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 60 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, marginBottom: 12 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  cardLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
  defaultBadge: { fontSize: 10, fontWeight: "800", color: colors.gold, borderWidth: 1, borderColor: colors.gold, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  cardText: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  actions: { flexDirection: "row", gap: 18, marginTop: 12 },
  link: { color: colors.accent, fontWeight: "600" },
  danger: { color: colors.danger, fontWeight: "600" },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginBottom: 6 },
  input: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 15, color: colors.text, marginBottom: 14 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 8 },
  checkBox: { fontSize: 20, color: colors.accent },
  checkLabel: { color: colors.text, fontSize: 14 },
  primary: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: "center", marginTop: 12 },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.6 },
  ghost: { padding: 14, alignItems: "center", marginTop: 8 },
  ghostText: { color: colors.muted, fontWeight: "600" },
});
