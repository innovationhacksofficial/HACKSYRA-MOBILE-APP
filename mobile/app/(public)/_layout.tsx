import React, { useState } from "react";
import { Platform, Pressable, ScrollView, StatusBar as RNStatusBar, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Slot, usePathname, useRouter } from "expo-router";
import {
  Bookmark,
  ClipboardCheck,
  Compass,
  Home,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { Avatar } from "@/components/ui";
import { CommandSearchModal } from "@/components/CommandSearchModal";
import { COLORS, FONTS, GRADIENTS, RADIUS, SHADOWS } from "@/theme/tokens";

const LOGO = require("../../assets/ih_logo.png");

const QUICK_LINKS = [
  { label: "Hackathons", href: "/(public)/hackathons" },
  { label: "Projects", href: "/(public)/projects" },
  { label: "Leaderboard", href: "/(public)/leaderboard" },
  { label: "Builders", href: "/(public)/builders" },
  { label: "Host", href: "/(public)/host" },
];

export default function PublicLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { firebaseUser, user, isAdmin } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);

  const cleanPath = pathname.replace(/\/\([^)]+\)/g, "") || "/";

  const tabs = isAdmin
    ? [
        { href: "/(public)", label: "Home", icon: Home, exact: true },
        { href: "/(admin)/reviews", label: "Reviews", icon: ClipboardCheck },
        { href: "/(admin)", label: "Admin", icon: ShieldCheck, isCenter: true, exact: true },
        { href: "/(admin)/users", label: "Users", icon: Users },
        { href: "/(admin)/settings", label: "Settings", icon: SlidersHorizontal },
      ]
    : [
        { href: "/(public)", label: "Home", icon: Home, exact: true },
        { href: "/(public)/hackathons", label: "Explore", icon: Compass },
        {
          href: firebaseUser ? "/(organizer)/create" : "/(auth)/signup",
          label: "Host",
          icon: Plus,
          isCenter: true,
        },
        {
          href: firebaseUser ? "/(dashboard)/saved" : "/(auth)/login",
          label: "Saved",
          icon: Bookmark,
        },
        {
          href: firebaseUser ? "/(dashboard)" : "/(auth)/login",
          label: "Me",
          icon: User,
        },
      ];

  return (
    <View style={styles.root}>
      {/* Compact mobile SiteHeader matching src/components/layout/SiteHeader.tsx */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, Platform.OS === "android" ? RNStatusBar.currentHeight ?? 24 : 6) + 2 },
        ]}
      >
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.replace("/(public)" as never)} style={styles.brand}>
            <Image source={LOGO} style={{ width: 32, height: 32 }} contentFit="contain" />
            <Text style={styles.wordmark} numberOfLines={1}>
              HACK<Text style={{ color: COLORS.electric }}>SYRA</Text>
            </Text>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable onPress={() => setSearchOpen(true)} accessibilityLabel="Search" style={styles.searchBtn}>
              <Search size={16} color={COLORS.textSecondary} />
            </Pressable>
            {firebaseUser ? (
              <Pressable
                onPress={() => router.push((isAdmin ? "/(admin)" : "/(dashboard)") as never)}
                accessibilityLabel="Open profile dashboard"
                style={styles.avatarOnlyBtn}
              >
                <Avatar name={user?.displayName || firebaseUser.displayName || "B"} src={user?.photoURL || firebaseUser.photoURL} size="sm" />
              </Pressable>
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Pressable onPress={() => router.push("/(auth)/login" as never)} style={styles.loginBtn}>
                  <Text style={styles.loginText}>Log in</Text>
                </Pressable>
                <Pressable onPress={() => router.push("/(auth)/signup" as never)}>
                  <LinearGradient
                    colors={[COLORS.electric, COLORS.electricMid, "#009DFF"]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.signupBtn}
                  >
                    <Text style={styles.signupText}>Sign up</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            )}
          </View>
        </View>

        {/* Mobile quick pills row matching SiteHeader.tsx */}
        <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {QUICK_LINKS.filter((l) => !(isAdmin && l.label === "Host")).map((l) => {
            const target = l.href.replace(/\/\([^)]+\)/g, "");
            const active = cleanPath === target || cleanPath.startsWith(`${target}/`);
            return (
              <Pressable
                key={l.label}
                onPress={() => router.push(l.href as never)}
                style={[styles.quickPill, active && styles.quickPillActive]}
              >
                <Text style={[styles.quickPillText, active && styles.quickPillTextActive]}>
                  {l.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ flex: 1 }}>
        <Slot />
      </View>

      {/* Exact MobileTabBar matching src/components/layout/MobileTabBar.tsx */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
        {tabs.map((tab) => {
          const cleanHref = tab.href.replace(/\/\([^)]+\)/g, "") || "/";
          const active = tab.exact
            ? cleanPath === cleanHref
            : cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
          const Icon = tab.icon;

          if (tab.isCenter) {
            return (
              <Pressable
                key={tab.label}
                onPress={() => router.push(tab.href as never)}
                style={styles.centerSlot}
              >
                <LinearGradient
                  colors={[...GRADIENTS.tabCenter]}
                  style={styles.centerBtn}
                >
                  <Icon size={22} color={COLORS.white} strokeWidth={2.5} />
                </LinearGradient>
                <Text style={styles.centerLabel}>{tab.label}</Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={tab.label}
              onPress={() => router.push(tab.href as never)}
              style={styles.tabSlot}
            >
              {active ? <View style={styles.activeDotBar} /> : null}
              <Icon
                size={20}
                color={active ? COLORS.brand : COLORS.textMuted}
                strokeWidth={active ? 2.4 : 2}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  header: {
    backgroundColor: "rgba(255,255,255,0.98)",
    borderBottomWidth: 1,
    borderBottomColor: "#E3EEFF",
    ...SHADOWS.xs,
  },
  headerTop: {
    height: 52,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  wordmark: { fontFamily: FONTS.displayExtra, fontSize: 17.5, color: COLORS.ink, letterSpacing: -0.4 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 99,
    backgroundColor: "#F5F8FF",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOnlyBtn: {
    width: 34,
    height: 34,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: COLORS.brand200,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  avatarPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingLeft: 5,
    paddingRight: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.white,
  },
  avatarPillText: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.heading },
  loginBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  loginText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink },
  signupBtn: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOWS.brand,
  },
  signupText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.white },
  pillsRow: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(227,238,255,0.7)",
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: "#F5F8FF",
    borderWidth: 1,
    borderColor: "#E3EEFF",
  },
  quickPillActive: {
    backgroundColor: COLORS.electric,
    borderColor: COLORS.electric,
  },
  quickPillText: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.ink },
  quickPillTextActive: { color: COLORS.white },
  tabBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "rgba(255,255,255,0.98)",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    ...SHADOWS.barTop,
  },
  tabSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    gap: 3,
    position: "relative",
  },
  activeDotBar: {
    position: "absolute",
    top: -6,
    width: 32,
    height: 3.5,
    borderRadius: 99,
    backgroundColor: COLORS.brand,
  },
  tabLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.textMuted },
  tabLabelActive: { fontFamily: FONTS.bodyBold, color: COLORS.brand },
  centerSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 4,
  },
  centerBtn: {
    marginTop: -22,
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3.5,
    borderColor: COLORS.white,
    ...SHADOWS.brand,
  },
  centerLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.brand,
    marginTop: 3,
  },
});
