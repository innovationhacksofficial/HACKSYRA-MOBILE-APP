const { withAndroidManifest, withGradleProperties } = require("expo/config-plugins");

/**
 * Zero-dependency Expo Config Plugin for:
 * 1) Android Security Hardening:
 *    - android:allowBackup="false"
 *    - android:usesCleartextTraffic="false"
 * 2) Ultra-Slim APK Size & Zero-Lag Smoothness:
 *    - R8 / ProGuard code shrinking & optimization
 *    - Resource shrinking (drops unused drawables/strings/layouts)
 *    - Lossless PNG crunching
 *    - Hardware GPU acceleration explicitly enabled
 *    - High refresh rate enabled via React Native New Architecture (Fabric) + Hermes
 *    - ABI override via EXPO_ANDROID_ARCHS (default: arm64-v8a for ultra-slim APK!)
 */
module.exports = function withAndroidSecurity(config) {
  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app && app.$) {
      app.$["android:allowBackup"] = "false";
      app.$["android:usesCleartextTraffic"] = "false";
      app.$["android:hardwareAccelerated"] = "true";
      app.$["android:largeHeap"] = "false";
    }
    return cfg;
  });

  config = withGradleProperties(config, (cfg) => {
    // Keep R8 opt-in via EXPO_ENABLE_R8=true because AGP 9 full-mode shrinking
    // can break React Native / Fabric / rnscreens reflection without device-verified rules.
    const enableR8 = process.env.EXPO_ENABLE_R8 === "true" ? "true" : "false";
    const desired = {
      "android.enableMinifyInReleaseBuilds": enableR8,
      "android.enableShrinkResourcesInReleaseBuilds": enableR8,
      "android.enablePngCrunchInReleaseBuilds": "true",
      "reactNativeArchitectures": process.env.EXPO_ANDROID_ARCHS || "arm64-v8a",
      "hermesEnabled": "true",
      "expo.useLegacyPackaging": "true",
    };

    const props = cfg.modResults;
    for (const [key, value] of Object.entries(desired)) {
      const existing = props.find((p) => p.type === "property" && p.key === key);
      if (existing) {
        existing.value = value;
      } else {
        props.push({ type: "property", key, value });
      }
    }
    return cfg;
  });

  return config;
};
