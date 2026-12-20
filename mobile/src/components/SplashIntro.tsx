import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import { COLORS, FONTS } from "@/theme/tokens";

const LOGO = require("../../assets/ih_logo.png");

/**
 * Ultra-lightweight, zero-dependency HACKSYRA Logo Intro Animation.
 * Runs 100% on the native UI/RenderThread (`useNativeDriver: true`) so it hits
 * the device's full hardware refresh rate (60 / 90 / 120 / 144 Hz) with ZERO lag
 * and ZERO extra APK MB (no Lottie, no Reanimated bloat!).
 */
export function SplashIntro({ onDone }: { onDone: () => void }) {
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.62)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ringSpin = useRef(new Animated.Value(0)).current;
  const ringSpinRev = useRef(new Animated.Value(0)).current;
  const haloScale = useRef(new Animated.Value(0.5)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinA = Animated.loop(
      Animated.timing(ringSpin, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const spinB = Animated.loop(
      Animated.timing(ringSpinRev, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinA.start();
    spinB.start();

    Animated.sequence([
      // Phase 1: Crisp logo spring pop + halo expand
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(haloScale, {
          toValue: 1.15,
          duration: 520,
          easing: Easing.out(Easing.exp),
          useNativeDriver: true,
        }),
        Animated.timing(haloOpacity, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
      // Phase 2: Brand wordmark glide + hairline progress sweep
      Animated.parallel([
        Animated.timing(textY, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 1,
          duration: 460,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // Phase 3: Subtle hold then GPU zoom-fade exit straight into the app
      Animated.delay(140),
      Animated.parallel([
        Animated.timing(containerOpacity, {
          toValue: 0,
          duration: 300,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(containerScale, {
          toValue: 1.06,
          duration: 300,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      spinA.stop();
      spinB.stop();
      onDone();
    });

    return () => {
      spinA.stop();
      spinB.stop();
    };
  }, [
    containerOpacity,
    containerScale,
    haloOpacity,
    haloScale,
    logoOpacity,
    logoScale,
    onDone,
    progress,
    ringSpin,
    ringSpinRev,
    textOpacity,
    textY,
  ]);

  const rotCW = ringSpin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const rotCCW = ringSpinRev.interpolate({ inputRange: [0, 1], outputRange: ["360deg", "0deg"] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.overlay,
        { opacity: containerOpacity, transform: [{ scale: containerScale }] },
      ]}
    >
      <LinearGradient colors={["#FFFFFF", "#F4F8FF", "#E8F1FF"]} style={StyleSheet.absoluteFill} />

      <View style={styles.stage}>
        {/* Expanding ambient blue halo */}
        <Animated.View
          style={[
            styles.halo,
            { opacity: haloOpacity, transform: [{ scale: haloScale }] },
          ]}
        />

        {/* Outer orbital ring */}
        <Animated.View style={[styles.ringWrap, { transform: [{ rotate: rotCW }] }]}>
          <Svg width={152} height={152}>
            <Circle
              cx={76}
              cy={76}
              r={70}
              stroke={COLORS.brand}
              strokeWidth={3.5}
              strokeDasharray="120 320"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Inner counter-rotating cyan ring */}
        <Animated.View style={[styles.ringWrap, { transform: [{ rotate: rotCCW }] }]}>
          <Svg width={132} height={132}>
            <Circle
              cx={66}
              cy={66}
              r={60}
              stroke={COLORS.aqua400}
              strokeWidth={2}
              strokeDasharray="14 10"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Real HACKSYRA spherical logo */}
        <Animated.View
          style={[
            styles.logoBox,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Image source={LOGO} style={styles.logo} contentFit="contain" />
        </Animated.View>
      </View>

      {/* Brand Wordmark */}
      <Animated.View
        style={[
          styles.wordmarkWrap,
          { opacity: textOpacity, transform: [{ translateY: textY }] },
        ]}
      >
        <Text style={styles.wordmark}>
          HACK<Text style={{ color: COLORS.brand }}>SYRA</Text>
        </Text>
        <Text style={styles.subtitle}>INNOVATION HACKS</Text>

        {/* GPU scaleX progress bar (zero layout reflow!) */}
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.trackFill,
              { transform: [{ scaleX: progress }] },
            ]}
          />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    backgroundColor: COLORS.white,
  },
  stage: {
    width: 164,
    height: 164,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: "rgba(21, 101, 216, 0.09)",
  },
  ringWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  logoBox: {
    width: 96,
    height: 96,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: COLORS.white,
  },
  logo: {
    width: 96,
    height: 96,
  },
  wordmarkWrap: {
    alignItems: "center",
    gap: 4,
  },
  wordmark: {
    fontFamily: FONTS.displayExtra,
    fontSize: 30,
    letterSpacing: -0.6,
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    letterSpacing: 3,
    color: COLORS.textSecondary,
  },
  track: {
    marginTop: 14,
    width: 140,
    height: 3.5,
    borderRadius: 99,
    backgroundColor: COLORS.brand100,
    overflow: "hidden",
  },
  trackFill: {
    width: "100%",
    height: "100%",
    borderRadius: 99,
    backgroundColor: COLORS.brand,
    transformOrigin: "left",
  },
});
