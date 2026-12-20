import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  signInWithCustomToken,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { Eye, EyeOff, Lock, Mail } from "lucide-react-native";
import { AuthHeaderBanner } from "@/components/AuthHeaderBanner";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Button, Field, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { authErrorMessage, useAuth } from "@/lib/auth";
import { clientAuth, firebaseReady } from "@/lib/firebase";
import { usePlatformStats } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

type RoleTab = "participant" | "organizer" | "judge";

export default function LoginScreen() {
  const router = useRouter();
  const toast = useToast();
  const { bootstrapUser } = useAuth();
  const { data: stats } = usePlatformStats();

  const [roleTab, setRoleTab] = useState<RoleTab>("participant");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);
    if (!firebaseReady()) {
      setError("Please configure Firebase keys in mobile/.env to sign in.");
      return;
    }
    const id = identifier.trim();
    if (!id || !password) {
      setError("Please enter your email/username and password.");
      return;
    }
    setSubmitting(true);
    try {
      const auth = clientAuth();
      if (id.includes("@")) {
        await signInWithEmailAndPassword(auth, id, password);
      } else {
        const res = await api<{ customToken?: string }>("/api/auth/resolve-identifier", {
          method: "POST",
          body: { identifier: id, password },
        });
        if (res.customToken) {
          await signInWithCustomToken(auth, res.customToken);
        } else {
          throw new Error("Invalid username or password.");
        }
      }
      await bootstrapUser({ role: roleTab === "judge" ? undefined : roleTab });
      toast.success("Signed in!");
      router.replace(
        (roleTab === "organizer" ? "/(organizer)" : roleTab === "judge" ? "/(judge)" : "/(dashboard)") as never
      );
    } catch (err) {
      setError(authErrorMessage(err, "Incorrect email or password."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <AuthHeaderBanner
          title="WELCOME BACK!"
          subtitle="Sign in to join hackathons, teams & judging"
        />

        <View style={styles.body}>
          {/* Role selector pills matching AuthFlipCard */}
          <View style={styles.roleRow}>
            {(["participant", "organizer", "judge"] as RoleTab[]).map((r) => {
              const active = r === roleTab;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRoleTab(r)}
                  style={[styles.rolePill, active && styles.rolePillActive]}
                >
                  <Text style={[styles.roleText, active && styles.roleTextActive]}>
                    {r === "participant" ? "Student" : r === "organizer" ? "Organizer" : "Judge"}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <GoogleSignInButton
            label="Continue with Google"
            mode="login"
            disabled={submitting}
            roleTab={roleTab}
            onBusy={setSubmitting}
            onError={setError}
          />

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>EMAIL OR USERNAME</Text>
            <View style={styles.line} />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={{ gap: 14 }}>
            <Field label="Email or Username">
              <Input
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="you@college.edu or username"
                leftIcon={<Mail size={16} color={COLORS.brand} />}
              />
            </Field>

            <Field label="Password">
              <Input
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter password"
                leftIcon={<Lock size={16} color={COLORS.brand} />}
                rightIcon={
                  <Pressable hitSlop={8} onPress={() => setShowPw((v) => !v)}>
                    {showPw ? <EyeOff size={17} color={COLORS.textMuted} /> : <Eye size={17} color={COLORS.textMuted} />}
                  </Pressable>
                }
              />
            </Field>

            <Pressable
              onPress={() => router.push("/(auth)/forgot-password" as never)}
              style={{ alignSelf: "flex-end" }}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>

            <Button variant="primary" size="lg" fullWidth loading={submitting} onPress={handleLogin}>
              Log In
            </Button>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchPrompt}>Don&apos;t have an account? </Text>
            <Pressable onPress={() => router.replace("/(auth)/signup" as never)}>
              <Text style={styles.switchLink}>Sign Up</Text>
            </Pressable>
          </View>

          {/* Compact 2x2 platform pulse stats matching AuthStatsPanel */}
          <View style={styles.statsBox}>
            {[
              { label: "Live Events", val: stats?.liveHackathons ?? 0 },
              { label: "Builders", val: stats?.users ?? 0 },
              { label: "Registrations", val: stats?.totalRegistrations ?? 0 },
              { label: "Projects", val: stats?.totalProjects ?? 0 },
            ].map((s) => (
              <View key={s.label} style={styles.statCell}>
                <Text style={styles.statVal}>{s.val.toLocaleString("en-IN")}</Text>
                <Text style={styles.statLbl}>{s.label}</Text>
              </View>
            ))}
          </View>

          <Pressable onPress={() => router.replace("/(public)" as never)} style={{ alignSelf: "center", marginTop: 6 }}>
            <Text style={styles.backHome}>← Back to HACKSYRA Home</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  body: { padding: 20, gap: 16 },
  roleRow: { flexDirection: "row", gap: 8 },
  rolePill: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgApp,
  },
  rolePillActive: {
    backgroundColor: COLORS.brand50,
    borderColor: COLORS.brand,
  },
  roleText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.textSecondary },
  roleTextActive: { color: COLORS.brand },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { fontFamily: FONTS.bodyBold, fontSize: 10.5, letterSpacing: 0.7, color: COLORS.textSubtle },
  errorBox: {
    backgroundColor: COLORS.redBg,
    borderWidth: 1.5,
    borderColor: COLORS.redBorder,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  errorText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.redText },
  forgotText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.brand },
  switchRow: { flexDirection: "row", justifyContent: "center", marginTop: 2 },
  switchPrompt: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary },
  switchLink: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.brand },
  statsBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
    padding: 14,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.brand50,
    borderWidth: 1.5,
    borderColor: COLORS.brand200,
  },
  statCell: { width: "47%", alignItems: "center", paddingVertical: 6 },
  statVal: { fontFamily: FONTS.stats, fontSize: 20, color: COLORS.heading },
  statLbl: { fontFamily: FONTS.bodySemi, fontSize: 11, color: COLORS.textSecondary },
  backHome: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.textMuted },
});
