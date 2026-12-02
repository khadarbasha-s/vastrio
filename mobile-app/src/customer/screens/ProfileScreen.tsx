import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerApi } from "@/customer/api";
import { useAuthStore } from "@/store/authStore";
import { getErrorMessage } from "@/utils/errors";
import { colors } from "@/utils/theme";

export default function ProfileScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: customerApi.profile });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (profile.data) {
      setFullName(profile.data.full_name ?? "");
      setEmail(profile.data.email ?? "");
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: () =>
      customerApi.updateProfile({
        full_name: fullName.trim() || undefined,
        email: email.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      Alert.alert("Saved", "Your profile has been updated.");
    },
    onError: (err) => Alert.alert("Could not save", getErrorMessage(err)),
  });

  const logout = async () => {
    await useAuthStore.getState().logout();
    router.replace("/");
  };

  if (profile.isLoading) return <ActivityIndicator color={colors.accent} style={styles.loader} />;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Profile</Text>
      <Text style={styles.mobile}>{profile.data?.mobile}</Text>

      <Text style={styles.label}>Full name</Text>
      <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Your name" placeholderTextColor={colors.faint} />

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="you@email.com"
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Pressable style={[styles.primary, save.isPending && styles.disabled]} onPress={() => save.mutate()} disabled={save.isPending}>
        <Text style={styles.primaryText}>{save.isPending ? "Saving…" : "Save changes"}</Text>
      </Pressable>

      <Pressable style={styles.row} onPress={() => router.push("/addresses")}>
        <Text style={styles.rowText}>Address book</Text>
        <Text style={styles.arrow}>→</Text>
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
  title: { fontSize: 24, fontWeight: "900", color: colors.text },
  mobile: { fontSize: 13, color: colors.muted, marginTop: 4, marginBottom: 20 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginBottom: 8 },
  input: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 15, color: colors.text, marginBottom: 16 },
  primary: { backgroundColor: colors.primary, padding: 16, borderRadius: 12, alignItems: "center", marginTop: 4 },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  disabled: { opacity: 0.6 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, marginTop: 24 },
  rowText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  arrow: { color: colors.accent, fontSize: 18 },
  logout: { marginTop: 32, padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger, alignItems: "center" },
  logoutText: { color: colors.danger, fontWeight: "700", fontSize: 15 },
});
