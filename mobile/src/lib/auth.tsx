import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onIdTokenChanged, signOut as fbSignOut, type User as FirebaseUser } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import type { User, UserRole } from "@shared/types";
import { clientAuth, clientDb, firebaseReady } from "@/lib/firebase";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { api } from "@/lib/api";

const AUTH_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "Incorrect email or password.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/user-disabled": "This account has been disabled. Contact support if you think this is a mistake.",
  "auth/too-many-requests": "Too many attempts. Please wait a minute and try again.",
  "auth/email-already-in-use": "An account with this email already exists. Try logging in instead.",
  "auth/weak-password": "Please choose a stronger password (at least 8 characters).",
  "auth/password-does-not-meet-requirements":
    "Password must be 8+ characters with uppercase, lowercase, number, and symbol.",
  "auth/admin-restricted-operation": "Account registration is currently restricted.",
  "auth/missing-email": "Please enter your email address.",
  "auth/network-request-failed": "Network error. Check your internet connection and try again.",
  "auth/account-exists-with-different-credential":
    "An account already exists with this email using a different sign-in method (try Google Sign-In).",
  "auth/operation-not-allowed": "This sign-in method isn't enabled yet.",
  "auth/missing-password": "Please enter your password.",
};

export function authErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const code = (err as { code?: string })?.code;
  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  return friendlyErrorMessage(err, fallback);
}

interface BootstrapResult {
  created?: boolean;
  role?: string;
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  user: User | null;
  userLoaded: boolean;
  role: UserRole;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isJudge: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  bootstrapUser: (extra?: Record<string, unknown>) => Promise<BootstrapResult>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  user: null,
  userLoaded: false,
  role: "participant",
  isAdmin: false,
  isSuperAdmin: false,
  isJudge: false,
  loading: true,
  signOut: async () => {},
  bootstrapUser: async () => ({}),
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseReady()) {
      setLoading(false);
      setUserLoaded(true);
      return;
    }

    let unsubUserDoc: (() => void) | null = null;
    const auth = clientAuth();
    const unsubAuth = onIdTokenChanged(auth, (fbUser) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }

      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUser(null);
        setUserLoaded(true);
        setLoading(false);
        queryClient.clear();
        return;
      }

      setLoading(false);
      setUserLoaded(false);
      try {
        const ref = doc(clientDb(), COLLECTIONS.USERS, fbUser.uid);
        unsubUserDoc = onSnapshot(
          ref,
          (snap) => {
            if (snap.exists()) {
              setUser({ uid: snap.id, ...(snap.data() as Record<string, unknown>) } as unknown as User);
            } else {
              setUser(null);
            }
            setUserLoaded(true);
          },
          () => {
            setUserLoaded(true);
          }
        );
      } catch {
        setUserLoaded(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubUserDoc) unsubUserDoc();
    };
  }, [queryClient]);

  const roles = user?.roles ?? [];
  const isSuperAdmin = roles.includes("super_admin");
  const isAdmin = isSuperAdmin || roles.includes("admin");
  const isJudge = isSuperAdmin || roles.includes("judge");
  const role: UserRole = isSuperAdmin
    ? "super_admin"
    : isAdmin
      ? "admin"
      : isJudge
        ? "judge"
        : roles.includes("organizer") || user?.userType === "organizer"
          ? "organizer"
          : "participant";

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      user,
      userLoaded,
      role,
      isAdmin,
      isSuperAdmin,
      isJudge,
      loading,
      signOut: async () => {
        if (firebaseReady()) {
          await fbSignOut(clientAuth());
        }
        await AsyncStorage.removeItem("hacksyra_recent_searches").catch(() => {});
        setUser(null);
        queryClient.clear();
      },
      bootstrapUser: async (extra?: Record<string, unknown>) => {
        // Mobile skips cookie exchange (/api/auth/session) and authenticates with Bearer ID tokens!
        const res = await api<BootstrapResult>("/api/users/bootstrap", {
          method: "POST",
          body: extra ?? {},
        });
        return res ?? {};
      },
    }),
    [firebaseUser, user, userLoaded, role, isAdmin, isSuperAdmin, isJudge, loading, queryClient]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
