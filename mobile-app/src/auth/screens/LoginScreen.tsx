import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Alert, Image, ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useAuthStore } from "@/store/authStore";
import apiClient from "@/services/apiClient";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/services/apiClient";

export default function LoginScreen() {
  const router = useRouter();

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!mobile.trim()) {
      Alert.alert("Required", "Please enter your mobile number.");
      return;
    }
    if (!password) {
      Alert.alert("Required", "Please enter your password.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/login", {
        mobile: mobile.trim(),
        password,
      });

      await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, data.access_token);
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refresh_token);
      await useAuthStore.getState().loadSession();
      router.replace("/");
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Login failed. Please try again.";
      Alert.alert("Login Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Image source={require("../../../assets/logo.png")} style={styles.logo} resizeMode="contain" />

        <Text style={styles.heading}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to your VASTRIO account</Text>

        {/* Mobile */}
        <Text style={styles.label}>Mobile Number</Text>
        <TextInput
          style={styles.input}
          placeholder="+91 98765 43210"
          placeholderTextColor="#4A3D6A"
          keyboardType="phone-pad"
          value={mobile}
          onChangeText={setMobile}
          maxLength={15}
          autoFocus
        />

        {/* Password */}
        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="Enter your password"
            placeholderTextColor="#4A3D6A"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
            <Text style={{ fontSize: 18 }}>{showPassword ? "🙈" : "👁️"}</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 20 }} />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login →</Text>}
        </TouchableOpacity>

        <View style={styles.registerRow}>
          <Text style={styles.registerText}>Don't have an account? </Text>
          <Link href="/auth/register" style={styles.registerLink}>Register</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0C0917" },
  inner: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  logo: { width: 180, height: 80, alignSelf: "center", marginBottom: 24 },
  heading: { fontSize: 28, fontWeight: "900", color: "#EDE9FA", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#857AA8", marginBottom: 32 },
  label: {
    fontSize: 11, fontWeight: "700", letterSpacing: 1.2,
    textTransform: "uppercase", color: "#857AA8", marginBottom: 8,
  },
  input: {
    backgroundColor: "#150F28", borderWidth: 1.5, borderColor: "#2A1F44",
    borderRadius: 12, padding: 16, fontSize: 16, color: "#EDE9FA", marginBottom: 20,
  },
  passwordRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  eyeBtn: { padding: 8, backgroundColor: "#150F28", borderRadius: 10, borderWidth: 1.5, borderColor: "#2A1F44" },
  button: {
    backgroundColor: "#5A18CE", padding: 16, borderRadius: 12,
    alignItems: "center", marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  captchaNote: { textAlign: "center", fontSize: 11, color: "#4A3D6A", marginBottom: 20 },
  registerRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  registerText: { fontSize: 13, color: "#857AA8" },
  registerLink: { fontSize: 13, color: "#9B6EFF", fontWeight: "700" },
});
