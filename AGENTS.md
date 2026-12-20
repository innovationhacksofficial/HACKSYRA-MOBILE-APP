# HACKSYRA Workspace Rules (Web + Mobile Parity)

Follow these rules automatically for every change in this repository:

## 1. Web + Mobile Parity (Mandatory)
- Whenever the user requests **any** UI, feature, bug fix, data, API, auth, or security change, apply it to **both** the Next.js Web app (`src/`) **and** the Expo React Native Mobile app (`mobile/`) so both stay aligned and behave identically.
- Share canonical types and domain logic directly via `@shared/*` (`src/types/*`, `src/lib/domain/*`, `src/lib/content/*`, `src/lib/firebase/collections.ts`, `src/lib/security.ts`, `src/lib/errors.ts`). Never duplicate Firestore document schemas in `mobile/` (e.g. `PlatformStats.users`, `PlatformStats.listingFeeRevenueInPaise`, `Notification.isRead`).

## 2. Responsive, Zero-Overlap Design Standard
- **Web (`src/`):** Keep headers, nav bars, avatars, and dropdown menus unbroken from **320px mobile** through **1280px+ desktop** (`SiteHeader.tsx`, `AppShell.tsx`). Never truncate `HACKSYRA` on desktop (`sm:shrink-0 whitespace-nowrap`), never wrap `INNOVATION HACKS`, keep the full top-right profile avatar visible on 320px–390px screens, and use `max-sm:overflow-hidden` (not global `overflow-hidden`) so desktop dropdowns are never clipped.
- **Mobile (`mobile/`):**
  - Top headers and auth banners must guard against Android edge-to-edge overlap using `Math.max(insets.top, Platform.OS === "android" ? RNStatusBar.currentHeight ?? 24 : 6)`.
  - Header rows must fit cleanly down to **320px** (`flex: 1; minWidth: 0` on brand text, compact action buttons/pills, full visible avatar, zero overlap).
  - Never place `TextInput` inside `FlatList` `ListHeaderComponent` with inline JSX or `removeClippedSubviews`; use `keyboardShouldPersistTaps="handled"` on `ScrollView`/`FlatList` and `behavior={Platform.OS === "ios" ? "padding" : undefined}` on Android `KeyboardAvoidingView`.

## 3. Auth, Security & Android Stability
- Always map Firebase Auth error codes via `authErrorMessage()` before `friendlyErrorMessage()` so real user-facing errors (e.g., wrong password, Google-only account) are never masked.
- Keep Google Sign-In on Android native via `@react-native-google-signin/google-signin` (package `in.innovationhacks.hacksyra`, Firebase `SHA-1`/`SHA-256`, `webClientId`) — never revert to blocked custom-scheme browser redirects.
- Never commit, push, or print secrets; keep `.env.local`, `mobile/.env`, service-account JSONs, and keystores git-ignored.
- Keep `ErrorBoundary` exported in `mobile/app/_layout.tsx` and keep `mobile/android/app/proguard-rules.pro` complete whenever changing native Android dependencies.

## 4. Verify Before Every Reply
- After every code change, **check both Web and Mobile before replying**:
  1. Run root `npm run type-check` (`tsc --noEmit`) — must exit `0`.
  2. Run `mobile` `npx tsc --noEmit` — must exit `0`.
  3. Confirm responsive layout / parity impact on both Web and Mobile and honestly flag anything that could not be tested directly (e.g., physical phone behavior, undeployed Firebase rules, live web deploy).
- When rebuilding the Android release APK locally, use a temporary `C:\hx` junction (to avoid the spaces-in-path CMake/Ninja bug), set `NODE_ENV=production`, verify the output APK exists & its size, and always remove `C:\hx` afterward.

## 5. Git Constraint
- **Never commit or push to GitHub** unless the user explicitly asks to.
