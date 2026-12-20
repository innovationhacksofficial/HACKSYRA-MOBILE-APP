import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Circle } from "react-native-svg";
import { COLORS, FONTS } from "@/theme/tokens";

const LOGO = require("../../assets/ih_logo.png");

const SIZES = {
  xs: { stage: 26, orb: 18, stroke: 2 },
  sm: { stage: 56, orb: 38, stroke: 2.5 },
  md: { stage: 88, orb: 60, stroke: 3 },
  lg: { stage: 120, orb: 82, stroke: 3.5 },
} as const;

/**
 * Exact mobile replica of src/components/ui/OrbLoader.tsx:
 * Two counter-rotating SVG rings + spinning HACKSYRA logo orb core.
 */
export function OrbLoader({
  size = "md",
  label,
  fullScreen = false,
}: {
  size?: keyof typeof SIZES;
  label?: string;
  fullScreen?: boolean;
}) {
  const cfg = SIZES[size];
  const spinFast = useRef(new Animated.Value(0)).current;
  const spinRev = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const a1 = Animated.loop(
      Animated.timing(spinFast, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const a2 = Animated.loop(
      Animated.timing(spinRev, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    a1.start();
    a2.start();
    return () => {
      a1.stop();
      a2.stop();
    };
  }, [spinFast, spinRev]);

  const rotateFast = spinFast.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const rotateRev = spinRev.interpolate({
    inputRange: [0, 1],
    outputRange: ["360deg", "0deg"],
  });

  const outerR = (cfg.stage - cfg.stroke * 2) / 2;
  const innerR = outerR - Math.max(4, cfg.stroke * 2);
  const c = cfg.stage / 2;

  const content = (
    <View style={styles.center}>
      <View style={{ width: cfg.stage, height: cfg.stage, alignItems: "center", justifyContent: "center" }}>
        {/* Soft ambient glow */}
        <View
          style={{
            position: "absolute",
            width: cfg.stage * 0.9,
            height: cfg.stage * 0.9,
            borderRadius: 999,
            backgroundColor: "rgba(21, 101, 216, 0.08)",
          }}
        />
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: rotateFast }] }]}>
          <Svg width={cfg.stage} height={cfg.stage}>
            <Circle
              cx={c}
              cy={c}
              r={outerR}
              stroke={COLORS.brand}
              strokeWidth={cfg.stroke}
              strokeDasharray={`${Math.PI * outerR * 0.65} ${Math.PI * outerR * 1.4}`}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
        {size !== "xs" ? (
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: rotateRev }] }]}>
            <Svg width={cfg.stage} height={cfg.stage}>
              <Circle
                cx={c}
                cy={c}
                r={innerR}
                stroke={COLORS.aqua400}
                strokeWidth={Math.max(1.5, cfg.stroke - 1)}
                strokeDasharray="6 6"
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          </Animated.View>
        ) : null}
        <Animated.View
          style={{
            width: cfg.orb,
            height: cfg.orb,
            borderRadius: 999,
            overflow: "hidden",
            transform: [{ rotate: spinRev.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }],
          }}
        >
          <Image source={LOGO} style={{ width: cfg.orb, height: cfg.orb }} contentFit="contain" />
        </Animated.View>
      </View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );

  if (fullScreen) {
    return <View style={styles.fullScreen}>{content}</View>;
  }
  return content;
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
