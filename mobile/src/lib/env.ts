/**
 * Mobile environment bridge — maps EXPO_PUBLIC_* variables cleanly.
 * Never store server secrets (Firebase Admin private key, Razorpay secret, Cloudinary secret) here!
 */
export const mobileEnv = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL || "https://hacksyra.innovationhacks.in").replace(/\/+$/, ""),
  appUrl: (process.env.EXPO_PUBLIC_APP_URL || "https://hacksyra.innovationhacks.in").replace(/\/+$/, ""),
  appName: process.env.EXPO_PUBLIC_APP_NAME || "HACKSYRA",
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
  },
  google: {
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "",
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || "",
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || "",
  },
  razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || "",
  cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || "",
  githubAuthEnabled: process.env.EXPO_PUBLIC_AUTH_GITHUB_ENABLED === "true",
} as const;

export function hasFirebaseConfig(): boolean {
  return Boolean(
    mobileEnv.firebase.apiKey &&
      mobileEnv.firebase.projectId &&
      mobileEnv.firebase.appId
  );
}
