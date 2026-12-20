import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { initializeAuth, getAuth, type Auth, type Persistence } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hasFirebaseConfig, mobileEnv } from "@/lib/env";

// Note: getReactNativePersistence is exported in @firebase/auth's RN bundle at runtime.
// Using a tiny type-safe accessor avoids TS mismatches across Firebase 13 builds.
function getRNPersistence(): Persistence | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const authModule = require("firebase/auth") as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };
    return authModule.getReactNativePersistence?.(AsyncStorage);
  } catch {
    return undefined;
  }
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

export function firebaseReady(): boolean {
  return hasFirebaseConfig();
}

export function clientApp(): FirebaseApp {
  if (!hasFirebaseConfig()) {
    throw new Error("Firebase environment variables are not configured in mobile/.env");
  }
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(mobileEnv.firebase);
  }
  return appInstance;
}

export function clientAuth(): Auth {
  if (!authInstance) {
    const app = clientApp();
    try {
      const persistence = getRNPersistence();
      authInstance = persistence
        ? initializeAuth(app, { persistence })
        : getAuth(app);
    } catch {
      authInstance = getAuth(app);
    }
  }
  return authInstance;
}

export function clientDb(): Firestore {
  if (!dbInstance) {
    // Lightweight memory cache on RN (IndexedDB persistentMultipleTabManager is web-only)
    dbInstance = getFirestore(clientApp());
  }
  return dbInstance;
}

export function clientStorage(): FirebaseStorage {
  if (!storageInstance) {
    storageInstance = getStorage(clientApp());
  }
  return storageInstance;
}
