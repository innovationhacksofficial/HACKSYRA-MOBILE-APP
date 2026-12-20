import React from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import Svg, { Path } from "react-native-svg";
import { Button } from "@/components/ui";
import { authErrorMessage, useAuth } from "@/lib/auth";
import { mobileEnv } from "@/lib/env";
import { clientAuth, firebaseReady } from "@/lib/firebase";
import { useToast } from "@/lib/toast";

// Configure native Google Play Services Sign-In once (zero browser redirect, zero Error 400).
let configured = false;
function ensureGoogleConfigured() {
  if (configured || Platform.OS === "web" || !mobileEnv.google.webClientId) return;
  GoogleSignin.configure({
    webClientId: mobileEnv.google.webClientId,
    iosClientId: mobileEnv.google.iosClientId || undefined,
    offlineAccess: false,
  });
  configured = true;
}

export function hasPlatformGoogleSignIn(): boolean {
  if (Platform.OS === "android") return Boolean(mobileEnv.google.webClientId);
  if (Platform.OS === "ios") return Boolean(mobileEnv.google.iosClientId || mobileEnv.google.webClientId);
  return false;
}

function GoogleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <Path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <Path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </Svg>
  );
}

export function GoogleSignInButton({
  label = "Continue with Google",
  mode = "login",
  roleTab,
  disabled = false,
  onBusy,
  onError,
}: {
  label?: string;
  mode?: "login" | "signup";
  roleTab: "participant" | "organizer" | "judge";
  disabled?: boolean;
  onBusy: (busy: boolean) => void;
  onError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { bootstrapUser } = useAuth();

  if (!hasPlatformGoogleSignIn()) return null;

  async function handleGooglePress() {
    onError(null);
    if (!firebaseReady()) {
      onError("App authentication is not configured yet.");
      return;
    }
    try {
      onBusy(true);
      ensureGoogleConfigured();
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return;

      const idToken = response.data.idToken;
      if (!idToken) {
        onError("Google Sign-In did not return a token. Please try again.");
        return;
      }
      const cred = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(clientAuth(), cred);
      const res = await bootstrapUser({ role: roleTab });
      const isNewUser = Boolean(res?.created);
      toast.success(isNewUser || mode === "signup" ? "Welcome to HACKSYRA!" : "Welcome back!");
      const resolvedRole = res?.role || roleTab;
      const dest = isNewUser
        ? "/onboarding"
        : resolvedRole === "admin" || resolvedRole === "super_admin"
          ? "/(admin)"
          : resolvedRole === "organizer"
            ? "/(organizer)"
            : resolvedRole === "judge"
              ? "/(judge)"
              : "/(dashboard)";
      router.replace(dest as never);
    } catch (err) {
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) return;
        if (err.code === statusCodes.IN_PROGRESS) return;
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          onError("Google Play Services is unavailable or outdated on this device.");
          return;
        }
      }
      onError(authErrorMessage(err, "Google Sign-In failed. Please try again."));
    } finally {
      onBusy(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="lg"
      fullWidth
      leftIcon={<GoogleIcon />}
      disabled={disabled}
      onPress={handleGooglePress}
    >
      {label}
    </Button>
  );
}
