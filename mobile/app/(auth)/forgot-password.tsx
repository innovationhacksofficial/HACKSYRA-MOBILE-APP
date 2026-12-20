import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { CheckCircle2, Mail } from "lucide-react-native";
import { authErrorMessage } from "@/lib/auth";
import { Button, Card, Field, Input } from "@/components/ui";
import { mobileEnv } from "@/lib/env";
import { clientAuth, firebaseReady } from "@/lib/firebase";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

const LOGO = require("../../assets/ih_logo.png");

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!firebaseReady()) {
      setError("Firebase keys are not configured yet.");
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(clientAuth(), email.trim(), {
        url: `${mobileEnv.appUrl}/login`,
      });
      setSent(true);
    } catch (err) {
      const msg = authErrorMessage(err);
      if (String((err as { code?: string })?.code) === "auth/user-not-found") {
        setSent(true);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <Card style={styles.card}>
        <View style={styles.brand}>
          <Image source={LOGO} style={{ width: 44, height: 44 }} contentFit="contain" />
          <Text style={styles.wordmark}>
            HACK<Text style={{ color: COLORS.brand }}>SYRA</Text>
          </Text>
        </View>

        {sent ? (
          <View style={styles.sentWrap}>
            <CheckCircle2 size={46} color={COLORS.emerald} />
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>
              If an account exists for {email}, we&apos;ve sent a password reset link.
            </Text>
            <Button variant="primary" fullWidth onPress={() => router.replace("/(auth)/login" as never)}>
              Back to Log In
            </Button>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <View style={{ alignItems: "center", gap: 4 }}>
              <Text style={styles.title}>Reset your password</Text>
              <Text style={styles.subtitle}>Enter your account email and we&apos;ll send a reset link.</Text>
            </View>
            {error ? (
              <View style={styles.errBox}>
                <Text style={styles.errText}>{error}</Text>
              </View>
            ) : null}
            <Field label="Email Address">
              <Input
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="you@example.com"
                leftIcon={<Mail size={16} color={COLORS.brand} />}
              />
            </Field>
            <Button variant="primary" fullWidth loading={loading} onPress={handleSend}>
              Send Reset Link
            </Button>
            <Pressable onPress={() => router.replace("/(auth)/login" as never)} style={{ alignSelf: "center" }}>
              <Text style={styles.backLink}>← Back to log in</Text>
            </Pressable>
          </View>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: { width: "100%", maxWidth: 420, padding: 24, gap: 18 },
  brand: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  wordmark: { fontFamily: FONTS.displayExtra, fontSize: 22, color: COLORS.ink },
  title: { fontFamily: FONTS.display, fontSize: 20, color: COLORS.heading, textAlign: "center" },
  subtitle: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary, textAlign: "center", lineHeight: 19 },
  sentWrap: { alignItems: "center", gap: 12 },
  errBox: { backgroundColor: COLORS.redBg, borderWidth: 1, borderColor: COLORS.redBorder, borderRadius: RADIUS.md, padding: 10 },
  errText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.redText },
  backLink: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.brand, marginTop: 4 },
});
