import React, { useRef, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, Alert, Image, ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import Recaptcha, { RecaptchaRef } from "react-native-recaptcha-that-works";
import * as SecureStore from "expo-secure-store";
import { useAuthStore, UserRole } from "@/store/authStore";
import apiClient from "@/services/apiClient";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/services/apiClient";

const RECAPTCHA_SITE_KEY = "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI";

const ROLES: { label: string; value: UserRole; desc: string }[] = [
  { label: "Customer", value: "ROLE_CUSTOMER", desc: "Shop & track orders" },
  { label: "Seller",   value: "ROLE_SELLER",   desc: "Sell your products" },
  { label: "Delivery", value: "ROLE_DELIVERY",  desc: "Deliver orders" },
];

export default function RegisterScreen() {
  const router = useRouter();
  const recaptchaRef = useRef<RecaptchaRef>(null);

  const [mobile, setMobile]               = useState("");
  const [email, setEmail]                 = useState("");
  const [password, setPassword]           = useState("");
  const [confirmPassword, setConfirm]     = useState("");
  const [selectedRole, setSelectedRole]   = useState<UserRole>("ROLE_CUSTOMER");
  const [showPassword, setShowPassword]   = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [loading, setLoading]             = useState(false);

  const handleRegister = () => {
    if (!mobile.trim()) return Alert.alert("Required", "Enter your mobile number.");
    if (!password)       return Alert.alert("Required", "Enter a password.");
    if (password !== confirmPassword) return Alert.alert("Error", "Passwords do not match.");
    const pwdOk = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$/.test(password);
    if (!pwdOk) return Alert.alert(
      "Weak Password",
      "Password must be 8+ characters with uppercase, lowercase, number and special character."
    );
    recaptchaRef.current?.open();
  };

  const handleCaptchaVerify = async (captchaToken: string) => {
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/register", {
        mobile: mobile.trim(),
        email: email.trim() || undefined,
        password,
        confirm_password: confirmPassword,
        role: selectedRole,
        captcha_token: captchaToken,
      });

      await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, data.access_token);
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refresh_token);
      await useAuthStore.getState().loadSession();
      router.replace("/");
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Registration failed. Please try again.";
      Alert.alert("Registration Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Image source={require("../../../assets/logo.png")} style={styles.logo} resizeMode="contain" />

        <Text style={styles.heading}>Create Account</Text>
        <Text style={styles.subtitle}>Join VASTRIO — India's Fashion Marketplace</Text>

        {/* Role */}
        <Text style={styles.label}>I am a</Text>
        <View style={styles.roleRow}>
          {ROLES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[styles.roleCard, selectedRole === r.value && styles.roleCardActive]}
              onPress={() => setSelectedRole(r.value)}
              activeOpacity={0.7}
            >
              <Text style={[styles.roleName, selectedRole === r.value && styles.roleNameActive]}>{r.label}</Text>
              <Text style={[styles.roleDesc, selectedRole === r.value && styles.roleDescActive]}>{r.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Mobile */}
        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput style={styles.input} placeholder="+91 98765 43210" placeholderTextColor="#4A3D6A"
          keyboardType="phone-pad" value={mobile} onChangeText={setMobile} maxLength={15} />

        {/* Email */}
        <Text style={styles.label}>Email Address (optional)</Text>
        <TextInput style={styles.input} placeholder="you@email.com" placeholderTextColor="#4A3D6A"
          keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

        {/* Password */}
        <Text style={styles.label}>Password *</Text>
        <View style={styles.passwordRow}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="Min 8 chars, A-Z, 0-9, @#$"
            placeholderTextColor="#4A3D6A" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} />
          <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
            <Text style={{ fontSize: 18 }}>{showPassword ? "🙈" : "👁️"}</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 20 }} />

        {/* Confirm Password */}
        <Text style={styles.label}>Confirm Password *</Text>
        <View style={styles.passwordRow}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="Re-enter password"
            placeholderTextColor="#4A3D6A" secureTextEntry={!showConfirm} value={confirmPassword} onChangeText={setConfirm} />
          <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowConfirm(!showConfirm)}>
            <Text style={{ fontSize: 18 }}>{showConfirm ? "🙈" : "👁️"}</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 24 }} />

        <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister} disabled={loading} activeOpacity={0.8}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account →</Text>}
        </TouchableOpacity>

        <Text style={styles.captchaNote}>Protected by Google reCAPTCHA</Text>
        <Text style={styles.terms}>
          By registering, you agree to our{" "}
          <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
          <Text style={styles.termsLink}>Privacy Policy</Text>.
        </Text>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account? </Text>
          <Link href="/auth/login" style={styles.loginLink}>Login</Link>
        </View>
      </ScrollView>

      <Recaptcha
        ref={recaptchaRef}
        siteKey={RECAPTCHA_SITE_KEY}
        baseUrl="https://vastrio.in"
        size="normal"
        theme="dark"
        onVerify={handleCaptchaVerify}
        onError={() => Alert.alert("CAPTCHA Error", "Please try again.")}
        onExpire={() => Alert.alert("CAPTCHA Expired", "Please complete it again.")}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0C0917" },
  inner: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  logo: { width: 160, height: 70, alignSelf: "center", marginBottom: 20 },
  heading: { fontSize: 26, fontWeight: "900", color: "#EDE9FA", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#857AA8", marginBottom: 28 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", color: "#857AA8", marginBottom: 8 },
  input: { backgroundColor: "#150F28", borderWidth: 1.5, borderColor: "#2A1F44", borderRadius: 12, padding: 16, fontSize: 16, color: "#EDE9FA", marginBottom: 20 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 24, flexWrap: "wrap" },
  roleCard: { flex: 1, minWidth: 90, padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: "#2A1F44", backgroundColor: "#150F28" },
  roleCardActive: { borderColor: "#9B6EFF", backgroundColor: "#1C1434" },
  roleName: { fontSize: 13, fontWeight: "700", color: "#857AA8" },
  roleNameActive: { color: "#9B6EFF" },
  roleDesc: { fontSize: 11, color: "#4A3D6A", marginTop: 2 },
  roleDescActive: { color: "#6B55A8" },
  passwordRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  eyeBtn: { padding: 8, backgroundColor: "#150F28", borderRadius: 10, borderWidth: 1.5, borderColor: "#2A1F44" },
  button: { backgroundColor: "#5A18CE", padding: 16, borderRadius: 12, alignItems: "center", marginBottom: 12 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  captchaNote: { textAlign: "center", fontSize: 11, color: "#4A3D6A", marginBottom: 8 },
  terms: { fontSize: 11, color: "#4A3D6A", textAlign: "center", lineHeight: 16, marginBottom: 20 },
  termsLink: { color: "#9B6EFF" },
  loginRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  loginText: { fontSize: 13, color: "#857AA8" },
  loginLink: { fontSize: 13, color: "#9B6EFF", fontWeight: "700" },
});
