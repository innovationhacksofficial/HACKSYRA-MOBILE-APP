import React, { useMemo } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrbLoader } from "@/components/OrbLoader";
import { COLORS, FONTS } from "@/theme/tokens";

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

const ALLOWED_CHECKOUT_HOSTS = [
  "razorpay.com",
  "checkout.razorpay.com",
  "api.razorpay.com",
  "cdn.razorpay.com",
  "lumberjack.razorpay.com",
];

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function isAllowedWebViewUrl(url: string): boolean {
  if (!url || url === "about:blank") return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    // Allow Razorpay + standard bank ACS/3DS HTTPS pages during payment flow while blocking file/intent/javascript!
    if (ALLOWED_CHECKOUT_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) return true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Hardened Expo Go-friendly Razorpay Checkout modal using WebView.
 * Security hardening:
 * - Escapes JSON safely to prevent `</script>` breakout XSS
 * - Restricts originWhitelist to HTTPS only (blocks file://, javascript:, intent://)
 * - Disables file access, universal access, mixed content & multiple windows
 * - Validates onMessage payload shape strictly
 */
export function RazorpayCheckoutModal({
  visible,
  options,
  onSuccess,
  onCancel,
  onError,
}: {
  visible: boolean;
  options: {
    key: string;
    orderId: string;
    amount: number;
    currency?: string;
    name?: string;
    description?: string;
    prefillEmail?: string;
    prefillName?: string;
    prefillContact?: string;
  } | null;
  onSuccess: (payload: RazorpaySuccessPayload) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const insets = useSafeAreaInsets();

  const html = useMemo(() => {
    if (!options) return "";
    const safeOpts = escapeJsonForScript({
      key: options.key,
      amount: options.amount,
      currency: options.currency || "INR",
      name: options.name || "HACKSYRA",
      description: options.description || "Hackathon Registration",
      order_id: options.orderId,
      prefill: {
        name: options.prefillName || "",
        email: options.prefillEmail || "",
        contact: options.prefillContact || "",
      },
      theme: { color: "#1565D8" },
    });
    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>body{margin:0;background:#F8FAFC;font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;color:#0F172A;}</style>
</head>
<body>
  <p>Opening secure payment checkout...</p>
  <script>
    (function(){
      try {
        var opts = ${safeOpts};
        opts.handler = function(resp) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'success', payload: resp }));
        };
        opts.modal = {
          ondismiss: function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'cancel' }));
          }
        };
        var rzp = new Razorpay(opts);
        rzp.on('payment.failed', function(e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: (e && e.error && e.error.description) || 'Payment failed' }));
        });
        rzp.open();
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: String(err && err.message || 'Checkout unavailable') }));
      }
    })();
  </script>
</body>
</html>`;
  }, [options]);

  if (!visible || !options) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Secure Checkout</Text>
          <Pressable hitSlop={10} onPress={onCancel} accessibilityLabel="Close checkout" style={styles.closeBtn}>
            <X size={18} color={COLORS.slate700} />
          </Pressable>
        </View>
        <WebView
          originWhitelist={["https://*", "about:blank"]}
          source={{ html, baseUrl: "https://checkout.razorpay.com" }}
          javaScriptEnabled
          domStorageEnabled
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          mixedContentMode="never"
          setSupportMultipleWindows={false}
          startInLoadingState
          onShouldStartLoadWithRequest={(req: { url: string }) => isAllowedWebViewUrl(req.url)}
          renderLoading={() => (
            <View style={styles.loading}>
              <OrbLoader size="sm" label="Loading Razorpay..." />
            </View>
          )}
          onMessage={(event) => {
            try {
              const srcUrl = event.nativeEvent.url || "";
              if (srcUrl && !srcUrl.startsWith("https://checkout.razorpay.com") && srcUrl !== "about:blank") {
                return;
              }
              const msg = JSON.parse(event.nativeEvent.data) as {
                type: string;
                payload?: Partial<RazorpaySuccessPayload>;
                message?: string;
              };
              if (
                msg.type === "success" &&
                msg.payload &&
                typeof msg.payload.razorpay_payment_id === "string" &&
                typeof msg.payload.razorpay_order_id === "string" &&
                typeof msg.payload.razorpay_signature === "string" &&
                msg.payload.razorpay_payment_id.length > 0 &&
                msg.payload.razorpay_order_id.length > 0 &&
                msg.payload.razorpay_signature.length > 0
              ) {
                onSuccess({
                  razorpay_payment_id: msg.payload.razorpay_payment_id,
                  razorpay_order_id: msg.payload.razorpay_order_id,
                  razorpay_signature: msg.payload.razorpay_signature,
                });
              } else if (msg.type === "cancel") {
                onCancel();
              } else if (msg.type === "error") {
                onError(typeof msg.message === "string" ? msg.message.slice(0, 200) : "Payment failed");
              }
            } catch {
              onError("Unable to read payment response.");
            }
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 99,
    backgroundColor: COLORS.surface3,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
  },
});
