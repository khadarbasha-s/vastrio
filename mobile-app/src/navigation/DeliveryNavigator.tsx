import React from "react";
import { View, Text, StyleSheet } from "react-native";

// Phase 5: Replace with full tab navigator and delivery screens
export default function DeliveryNavigator() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Delivery Dashboard</Text>
      <Text style={styles.sub}>Phase 5 — Coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0C0917", justifyContent: "center", alignItems: "center" },
  text: { fontSize: 24, fontWeight: "700", color: "#EDE9FA" },
  sub: { fontSize: 14, color: "#857AA8", marginTop: 8 },
});
