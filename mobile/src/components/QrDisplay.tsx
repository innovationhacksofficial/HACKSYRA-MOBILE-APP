import React from "react";
import { StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

/**
 * Pure SVG QR code display — replaces web `qrcode` canvas `toDataURL`.
 * Ultra-lightweight, sharp at any screen density for venue check-in scanning!
 */
export function QrDisplay({ value, size = 140 }: { value?: string | null; size?: number }) {
  if (!value || !value.trim()) {
    return (
      <View style={[styles.fallback, { width: size, height: size }]}>
        <Text style={styles.fallbackText}>QR unavailable</Text>
      </View>
    );
  }

  return (
    <View style={[styles.box, { padding: 8 }]}>
      <QRCode
        value={value}
        size={size}
        color={COLORS.text}
        backgroundColor={COLORS.white}
        quietZone={2}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  fallback: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: COLORS.borderHover,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
