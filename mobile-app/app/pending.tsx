import { Pressable, Text, View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { colors } from "@/utils/theme";

export default function Pending() {
  const logout = async () => {
    await useAuthStore.getState().logout();
    router.replace("/");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dashboard coming soon</Text>
      <Text style={styles.sub}>The seller and delivery dashboards are built in later phases.</Text>
      <Pressable style={styles.btn} onPress={logout}>
        <Text style={styles.btnText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center", padding: 24 },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  sub: { fontSize: 14, color: colors.muted, marginTop: 8, textAlign: "center" },
  btn: { marginTop: 24, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, borderWidth: 1.5, borderColor: colors.danger },
  btnText: { color: colors.danger, fontWeight: "700" },
});
