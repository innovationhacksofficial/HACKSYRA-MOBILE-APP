import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Platform, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { safeExternalHref } from "@shared/lib/security";
import { OrbLoader } from "@/components/OrbLoader";
import { mobileEnv } from "@/lib/env";
import { openExternalUrl } from "@/lib/files";
import { COLORS } from "@/theme/tokens";

const APP_ORIGIN = new URL(mobileEnv.appUrl).origin;

/**
 * Ultra-smooth, security-hardened WebView wrapper for live HACKSYRA web app.
 * - Uses Android GPU hardware layer for buttery 60/90/120 Hz scrolling
 * - Fixes mobile header overflow (keeps top-right profile avatar 100% visible even before web redeploy!)
 * - Adds instant tap response & smooth touch momentum
 * - Handles Android hardware back button cleanly
 */
const SMOOTH_AND_HEADER_FIX_JS = `
(function(){
  try {
    var style = document.createElement('style');
    style.innerHTML = [
      'html, body { overscroll-behavior-y: none; -webkit-overflow-scrolling: touch; }',
      'header, nav[aria-label*="navigation"] { transform: translateZ(0); will-change: transform; }',
      'button, a, [role="button"], input, textarea { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }',
      '@media (max-width: 480px) {',
      '  header > div:first-child { padding-left: 10px !important; padding-right: 10px !important; gap: 4px !important; overflow: hidden !important; }',
      '  header > div:first-child > a { gap: 6px !important; min-width: 0 !important; flex-shrink: 1 !important; }',
      '  header > div:first-child > a span { font-size: 14.5px !important; }',
      '  header button[aria-label="Open global search"] { width: 32px !important; height: 32px !important; }',
      '  header button[aria-label="Switch workspace"] { height: 32px !important; padding-left: 8px !important; padding-right: 8px !important; font-size: 10.5px !important; }',
      '  header button[aria-label^="Notifications"] { width: 32px !important; height: 32px !important; }',
      '  header button[aria-label="Account menu"] { width: 32px !important; height: 32px !important; padding: 0 !important; border-radius: 999px !important; justify-content: center !important; }',
      '  header button[aria-label="Account menu"] svg { display: none !important; }',
      '}'
    ].join('\\n');
    document.head.appendChild(style);
  } catch (e) {}
})();
true;
`;

export default function WebViewScreen() {
  const insets = useSafeAreaInsets();
  const ref = useRef<{ goBack: () => void } | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack && ref.current) {
        ref.current.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <WebView
        ref={ref as never}
        source={{ uri: mobileEnv.appUrl }}
        javaScriptEnabled
        domStorageEnabled
        thirdPartyCookiesEnabled
        sharedCookiesEnabled
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        mixedContentMode="never"
        androidLayerType="hardware"
        overScrollMode="never"
        injectedJavaScript={SMOOTH_AND_HEADER_FIX_JS}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loader}>
            <OrbLoader size="md" label="Loading HACKSYRA..." />
          </View>
        )}
        onNavigationStateChange={(nav: { canGoBack: boolean }) => setCanGoBack(nav.canGoBack)}
        onShouldStartLoadWithRequest={(req: { url: string }) => {
          if (!req.url || req.url === "about:blank") return true;
          try {
            const parsed = new URL(req.url);
            if (parsed.origin === APP_ORIGIN) return true;
            if (
              parsed.hostname.endsWith("firebaseapp.com") ||
              parsed.hostname.endsWith("google.com") ||
              parsed.hostname.endsWith("razorpay.com")
            ) {
              return true;
            }
            const safe = safeExternalHref(req.url, { allowMailto: true });
            if (safe) openExternalUrl(safe);
            return false;
          } catch {
            return false;
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  loader: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
});
