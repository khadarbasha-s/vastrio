import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { OtpInput } from "react-native-otp-entry";
import { useAuthStore } from "@/store/authStore";

const RESEND_COOLDOWN = 30;

export default function OTPScreen() {
  const { mobile, role } = useLocalSearchParams<{ mobile: string; role: string }>();
  const router = useRouter();
  const { verifyOTP, requestOTP } = useAuthStore();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, []);

  const handleVerify = async (code: string) => {
    if (code.length !== 6) return;
    setLoading(true);
    try {
      await verifyOTP(mobile!, code);
      // Navigation is handled by RootNavigator after role is set in store
      router.replace("/");
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Invalid OTP. Please try again.";
      Alert.alert("Verification Failed", msg);
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    try {
      await requestOTP(mobile!, role as any);
      setCooldown(RESEND_COOLDOWN);
      timerRef.current = setInterval(() => {
        setCooldown((c) => {
          if (c <= 1) { clearInterval(timerRef.current!); return 0; }
          return c - 1;
        });
      }, 1000);
      Alert.alert("OTP Sent", "A new OTP has been sent to your number.");
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.detail ?? "Could not resend OTP.");
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Enter OTP</Text>
      <Text style={styles.subtitle}>
        A 6-digit code was sent to{"\n"}
        <Text style={styles.mobile}>{mobile}</Text>
      </Text>

      <OtpInput
        numberOfDigits={6}
        onTextChange={setOtp}
        onFilled={handleVerify}
        focusColor="#9B6EFF"
        theme={{
          containerStyle: styles.otpContainer,
          inputsContainerStyle: styles.otpInputs,
          pinCodeContainerStyle: styles.otpBox,
          pinCodeTextStyle: styles.otpText,
          focusedPinCodeContainerStyle: styles.otpBoxFocused,
        }}
      />

      {loading && (
        <ActivityIndicator color="#9B6EFF" size="large" style={{ marginTop: 24 }} />
      )}

      {!loading && (
        <TouchableOpacity
          style={[styles.verifyBtn, otp.length !== 6 && styles.verifyBtnDisabled]}
          onPress={() => handleVerify(otp)}
          disabled={otp.length !== 6}
          activeOpacity={0.8}
        >
          <Text style={styles.verifyText}>Verify OTP</Text>
        </TouchableOpacity>
      )}

      <View style={styles.resendRow}>
        <Text style={styles.resendLabel}>Didn't receive it? </Text>
        <TouchableOpacity onPress={handleResend} disabled={cooldown > 0}>
          <Text style={[styles.resendBtn, cooldown > 0 && styles.resendDisabled]}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.note}>OTP expires in 5 minutes · Max 3 attempts</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0C0917", padding: 24, paddingTop: 60 },
  back: { marginBottom: 32 },
  backText: { color: "#857AA8", fontSize: 15 },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#EDE9FA",
    marginBottom: 10,
    fontFamily: "serif",
  },
  subtitle: { fontSize: 15, color: "#857AA8", lineHeight: 22, marginBottom: 36 },
  mobile: { color: "#9B6EFF", fontWeight: "700" },
  otpContainer: { width: "100%", marginBottom: 32 },
  otpInputs: { justifyContent: "space-between" },
  otpBox: {
    width: 48,
    height: 56,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#2A1F44",
    backgroundColor: "#150F28",
  },
  otpBoxFocused: { borderColor: "#9B6EFF" },
  otpText: { fontSize: 22, fontWeight: "700", color: "#EDE9FA" },
  verifyBtn: {
    backgroundColor: "#5A18CE",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
  },
  verifyBtnDisabled: { opacity: 0.4 },
  verifyText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  resendRow: { flexDirection: "row", justifyContent: "center", marginBottom: 16 },
  resendLabel: { color: "#857AA8", fontSize: 14 },
  resendBtn: { color: "#9B6EFF", fontSize: 14, fontWeight: "700" },
  resendDisabled: { color: "#4A3D6A" },
  note: { textAlign: "center", fontSize: 11, color: "#4A3D6A" },
});
