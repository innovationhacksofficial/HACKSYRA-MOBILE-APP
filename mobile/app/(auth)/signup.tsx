import React, { useEffect, useState } from "react";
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
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { AtSign, Eye, EyeOff, Lock, Mail, User } from "lucide-react-native";
import { AuthHeaderBanner } from "@/components/AuthHeaderBanner";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Button, Field, Input, SwitchRow } from "@/components/ui";
import { api } from "@/lib/api";
import { authErrorMessage, useAuth } from "@/lib/auth";
import { clientAuth, firebaseReady } from "@/lib/firebase";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

type RoleTab = "participant" | "organizer";

function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export default function SignupScreen() {
  const router = useRouter();
  const toast = useToast();
  const { bootstrapUser } = useAuth();

  const [roleTab, setRoleTab] = useState<RoleTab>("participant");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameHint, setUsernameHint] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (clean.length < 3) {
      setUsernameHint(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api<{ available?: boolean }>(`/api/users/check-username?username=${encodeURIComponent(clean)}`);
        setUsernameHint(res.available ? "Username available" : "Already taken");
      } catch {
        setUsernameHint(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [username]);

  const score = passwordScore(password);

  async function handleSignup() {
    setError(null);
    if (!firebaseReady()) {
      setError("Please configure Firebase keys in mobile/.env to create an account.");
      return;
    }
    if (!name.trim() || !username.trim() || !email.trim() || !password) {
      setError("Please fill out all required fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPw) {
      setError("Passwords do not match.");
      return;
    }
    if (!accepted) {
      setError("Please accept the Terms of Service & Privacy Policy.");
      return;
    }

    setSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(clientAuth(), email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await bootstrapUser({
        displayName: name.trim(),
        username: username.trim().toLowerCase(),
        role: roleTab,
      });
      toast.success("Account created!");
      router.replace("/onboarding" as never);
    } catch (err) {
      setError(authErrorMessage(err, "Could not create your account."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
        <AuthHeaderBanner
          title="JOIN HACKSYRA!"
          subtitle="Build, compete, ship projects & host hackathons"
        />

        <View style={styles.body}>
          <View style={styles.roleRow}>
            {(["participant", "organizer"] as RoleTab[]).map((r) => {
              const active = r === roleTab;
              return (
                <Pressable key={r} onPress={() => setRoleTab(r)} style={[styles.rolePill, active && styles.rolePillActive]}>
                  <Text style={[styles.roleText, active && styles.roleTextActive]}>
                    {r === "participant" ? "Student / Builder" : "Organizer"}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <GoogleSignInButton
            label="Sign up with Google"
            mode="signup"
            roleTab={roleTab}
            disabled={submitting}
            onBusy={setSubmitting}
            onError={setError}
          />

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>OR SIGN UP WITH EMAIL</Text>
            <View style={styles.line} />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Field label="Full Name" required>
            <Input
              value={name}
              onChangeText={setName}
              placeholder="Your full name"
              leftIcon={<User size={16} color={COLORS.brand} />}
            />
          </Field>

          <Field
            label="Username"
            required
            hint={usernameHint ?? "Letters, numbers & underscores"}
          >
            <Input
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="yourhandle"
              leftIcon={<AtSign size={16} color={COLORS.brand} />}
            />
          </Field>

          <Field label="Email Address" required>
            <Input
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="you@college.edu"
              leftIcon={<Mail size={16} color={COLORS.brand} />}
            />
          </Field>

          <Field label="Password" required>
            <Input
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="At least 8 characters"
              leftIcon={<Lock size={16} color={COLORS.brand} />}
              rightIcon={
                <Pressable hitSlop={8} onPress={() => setShowPw((v) => !v)}>
                  {showPw ? <EyeOff size={17} color={COLORS.textMuted} /> : <Eye size={17} color={COLORS.textMuted} />}
                </Pressable>
              }
            />
          </Field>

          {/* 4-bar PasswordStrength meter matching PasswordStrength.tsx */}
          {password.length > 0 ? (
            <View style={styles.pwMeterRow}>
              {[1, 2, 3, 4].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.pwBar,
                    {
                      backgroundColor:
                        idx <= score
                          ? score <= 1
                            ? COLORS.red
                            : score === 2
                              ? COLORS.amber
                              : COLORS.emerald
                          : COLORS.border,
                    },
                  ]}
                />
              ))}
            </View>
          ) : null}

          <Field label="Confirm Password" required>
            <Input
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry={!showPw}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Repeat password"
              leftIcon={<Lock size={16} color={COLORS.brand} />}
            />
          </Field>

          <SwitchRow
            label="I agree to Terms & Privacy Policy"
            description="Viewable anytime in the app footer"
            value={accepted}
            onValueChange={setAccepted}
          />

          <Button variant="primary" size="lg" fullWidth loading={submitting} onPress={handleSignup}>
            Create Account
          </Button>

          <View style={styles.switchRow}>
            <Text style={styles.switchPrompt}>Already have an account? </Text>
            <Pressable onPress={() => router.replace("/(auth)/login" as never)}>
              <Text style={styles.switchLink}>Log in</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  body: { padding: 20, gap: 14 },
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
  rolePillActive: { backgroundColor: COLORS.brand50, borderColor: COLORS.brand },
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
  pwMeterRow: { flexDirection: "row", gap: 6, marginTop: -6 },
  pwBar: { flex: 1, height: 5, borderRadius: 99 },
  switchRow: { flexDirection: "row", justifyContent: "center", marginTop: 4 },
  switchPrompt: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary },
  switchLink: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.brand },
});
