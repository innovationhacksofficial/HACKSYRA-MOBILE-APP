import React from "react";
import { Platform, StatusBar as RNStatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient as SvgGrad, Polygon, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrbLoader } from "@/components/OrbLoader";
import { COLORS, FONTS } from "@/theme/tokens";

export function AuthHeaderBanner({ title, subtitle }: { title: string; subtitle: string }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === "android" ? RNStatusBar.currentHeight ?? 32 : 12) + 12;
  const h = topPad + 122;

  return (
    <View style={[styles.wrap, { height: h }]}>
      <Svg width={width} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGrad id="authGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={COLORS.authPanelStart} />
            <Stop offset="45%" stopColor={COLORS.authPanelMid} />
            <Stop offset="100%" stopColor={COLORS.authPanelEnd} />
          </SvgGrad>
        </Defs>
        <Polygon points={`0,0 ${width},0 ${width},${h * 0.82} 0,${h}`} fill="url(#authGrad)" />
      </Svg>
      <View style={[styles.content, { paddingTop: topPad }]}>
        <OrbLoader size="sm" />
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>REAL-TIME HACKATHON PLATFORM</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", overflow: "hidden" },
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  kicker: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: "rgba(255,255,255,0.78)",
  },
  title: {
    fontFamily: FONTS.displayExtra,
    fontSize: 22,
    color: COLORS.white,
    letterSpacing: -0.3,
    marginTop: 2,
  },
  subtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: "rgba(255,255,255,0.88)",
    marginTop: 2,
  },
});
