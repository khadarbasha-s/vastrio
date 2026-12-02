import React from "react";
import { View, Text, TextInput, StyleSheet, KeyboardTypeOptions } from "react-native";
import { colors } from "@/utils/theme";

type Props = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
};

export default function FormField({ label, value, onChangeText, placeholder, keyboardType, multiline, autoCapitalize }: Props) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", color: colors.muted, marginBottom: 6 },
  input: {
    backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12,
    padding: 12, fontSize: 15, color: colors.text, marginBottom: 14,
  },
  multiline: { minHeight: 90, textAlignVertical: "top" },
});
