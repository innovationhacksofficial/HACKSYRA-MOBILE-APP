import React, { useState } from "react";
import { Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { usePathname, useRouter } from "expo-router";
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  CreditCard,
  ExternalLink,
  Flag,
  Gavel,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Plus,
  ScrollText,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  Trophy,
  Users,
  Building2,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { useNotifications } from "@/lib/hooks";
import { Avatar, Button, Sheet } from "@/components/ui";
import { CommandSearchModal } from "@/components/CommandSearchModal";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";

const LOGO = require("../../assets/ih_logo.png");

export type WorkspaceArea = "participant" | "organizer" | "admin" | "judge";

interface WorkspaceNavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  exact?: boolean;
  primary?: boolean;
}

const AREA_TITLE: Record<WorkspaceArea, string> = {
  participant: "Participant",
  organizer: "Organizer Console",
  admin: "Platform Admin",
  judge: "Judge Portal",
};

const AREA_NAV: Record<WorkspaceArea, WorkspaceNavItem[]> = {
  participant: [
    { href: "/(dashboard)", label: "Overview", shortLabel: "Home", icon: LayoutDashboard, exact: true, primary: true },
    { href: "/(dashboard)/hackathons", label: "My Contributions", shortLabel: "Contribs", icon: Trophy, primary: true },
    { href: "/(dashboard)/teams", label: "Teams", shortLabel: "Teams", icon: Users, primary: true },
    { href: "/(dashboard)/projects", label: "My Projects", shortLabel: "Projects", icon: Code2, primary: true },
    { href: "/(dashboard)/submissions", label: "My Submissions", shortLabel: "Submits", icon: Send },
    { href: "/(dashboard)/tickets", label: "Tickets & QR", shortLabel: "Tickets", icon: Ticket },
    { href: "/(dashboard)/payments", label: "Payments", shortLabel: "Payments", icon: CreditCard },
    { href: "/(dashboard)/certificates", label: "Certificates", shortLabel: "Certs", icon: Award },
    { href: "/(dashboard)/messages", label: "Messages", shortLabel: "Chat", icon: MessageSquare },
    { href: "/(dashboard)/saved", label: "Saved Events", shortLabel: "Saved", icon: Bookmark },
    { href: "/(dashboard)/notifications", label: "Notifications", shortLabel: "Alerts", icon: Bell },
    { href: "/(dashboard)/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
  ],
  organizer: [
    { href: "/(organizer)", label: "Overview", shortLabel: "Home", icon: LayoutDashboard, exact: true, primary: true },
    { href: "/(organizer)/events", label: "My Events", shortLabel: "Events", icon: Trophy, primary: true },
    { href: "/(organizer)/create", label: "Create Hackathon", shortLabel: "Create", icon: Plus, primary: true },
    { href: "/(organizer)/participants", label: "Participants", shortLabel: "People", icon: Users, primary: true },
    { href: "/(organizer)/submissions", label: "Submissions", shortLabel: "Entries", icon: Send },
    { href: "/(organizer)/judging", label: "Judging", shortLabel: "Judging", icon: Gavel },
    { href: "/(organizer)/announcements", label: "Announcements", shortLabel: "Updates", icon: Megaphone },
    { href: "/(organizer)/analytics", label: "Analytics", shortLabel: "Stats", icon: BarChart3 },
    { href: "/(organizer)/certificates", label: "Certificates", shortLabel: "Certs", icon: Award },
    { href: "/(organizer)/payments", label: "Payments", shortLabel: "Payments", icon: CreditCard },
    { href: "/(organizer)/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
  ],
  admin: [
    { href: "/(admin)", label: "Dashboard", shortLabel: "Home", icon: ShieldCheck, exact: true, primary: true },
    { href: "/(admin)/reviews", label: "Review Queue", shortLabel: "Reviews", icon: ClipboardCheck, primary: true },
    { href: "/(admin)/hackathons", label: "All Hackathons", shortLabel: "Events", icon: Trophy, primary: true },
    { href: "/(admin)/users", label: "Users & Students", shortLabel: "Users", icon: Users, primary: true },
    { href: "/(admin)/organizations", label: "Organizations", shortLabel: "Orgs", icon: Building2 },
    { href: "/(admin)/reports", label: "Reports", shortLabel: "Reports", icon: Flag },
    { href: "/(admin)/payments", label: "Payments", shortLabel: "Payments", icon: CreditCard },
    { href: "/(admin)/seo", label: "SEO & Growth", shortLabel: "SEO", icon: Globe },
    { href: "/(admin)/settings", label: "Platform Settings", shortLabel: "Settings", icon: SlidersHorizontal },
    { href: "/(admin)/audit", label: "Audit Log", shortLabel: "Audit", icon: ScrollText },
  ],
  judge: [
    { href: "/(judge)", label: "Current Judging", shortLabel: "Current", icon: Gavel, exact: true, primary: true },
    { href: "/(judge)/history", label: "History", shortLabel: "History", icon: CheckCircle2, primary: true },
    { href: "/(judge)/request", label: "Request Judging", shortLabel: "Request", icon: Mail, primary: true },
  ],
};

function matchesPath(pathname: string, href: string, exact?: boolean) {
  const cleanHref = href.replace(/\/\([^)]+\)/g, "") || "/";
  const cleanPath = pathname.replace(/\/\([^)]+\)/g, "") || "/";
  if (exact) return cleanPath === cleanHref;
  return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
}

export function WorkspaceShell({
  area,
  children,
}: {
  area: WorkspaceArea;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { firebaseUser, user, isAdmin, isSuperAdmin, isJudge, signOut } = useAuth();
  const { data: notifs } = useNotifications(firebaseUser?.uid, 20);
  const unreadCount = (notifs ?? []).filter((n) => !n.isRead).length;

  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const items = AREA_NAV[area];
  const primary = items.filter((i) => i.primary).slice(0, 4);
  const activeItem = items.find((i) => matchesPath(pathname, i.href, i.exact)) ?? items[0];
  const displayName = user?.displayName || firebaseUser?.displayName || "Builder";

  const workspaces = [
    ...(isAdmin ? [{ id: "admin" as WorkspaceArea, label: "Platform Admin", href: "/(admin)", icon: ShieldCheck }] : []),
    ...(!isAdmin || isSuperAdmin ? [{ id: "participant" as WorkspaceArea, label: "Student", href: "/(dashboard)", icon: LayoutDashboard }] : []),
    ...(!isAdmin || isSuperAdmin ? [{ id: "organizer" as WorkspaceArea, label: "Organizer", href: "/(organizer)", icon: Trophy }] : []),
    ...(isJudge ? [{ id: "judge" as WorkspaceArea, label: "Judge Portal", href: "/(judge)", icon: Gavel }] : []),
  ];

  async function handleSignOut() {
    setMoreOpen(false);
    await signOut();
    router.replace("/(public)" as never);
  }

  return (
    <View style={styles.root}>
      {/* Top sticky header matching AppShell.tsx — guaranteed zero overlap down to 320px */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, Platform.OS === "android" ? RNStatusBar.currentHeight ?? 24 : 6) + 4 },
        ]}
      >
        <Pressable onPress={() => router.push("/(public)" as never)} style={styles.brandRow}>
          <View style={styles.logoTile}>
            <Image source={LOGO} style={{ width: 22, height: 22 }} contentFit="contain" />
          </View>
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <Text style={styles.wordmark} numberOfLines={1}>
              HACK<Text style={{ color: COLORS.brand }}>SYRA</Text>
            </Text>
            <Text style={styles.areaLabel} numberOfLines={1}>
              {activeItem?.label ?? AREA_TITLE[area]}
            </Text>
          </View>
        </Pressable>

        <View style={styles.headerActions}>
          <Pressable onPress={() => setSearchOpen(true)} style={styles.iconBtn} accessibilityLabel="Search">
            <Search size={15} color={COLORS.brand} />
          </Pressable>
          {workspaces.length > 1 ? (
            <Pressable onPress={() => setMoreOpen(true)} style={styles.switchPill} accessibilityLabel="Switch workspace">
              <ArrowLeftRight size={11} color={COLORS.brand} />
              <Text style={styles.switchText} numberOfLines={1}>
                {area === "participant" ? "Stu" : area === "organizer" ? "Org" : area === "judge" ? "Jdg" : "Adm"}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => router.push("/(dashboard)/notifications" as never)}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <Bell size={15} color={COLORS.slate700} />
            {unreadCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => router.push("/(dashboard)/settings" as never)}
            accessibilityLabel="Profile"
            style={styles.profileTopBtn}
          >
            <Avatar name={displayName} src={user?.photoURL || firebaseUser?.photoURL} size="sm" />
          </Pressable>
        </View>
      </View>

      {/* Main content */}
      <View style={styles.main}>{children}</View>

      {/* Bottom 5-slot navigation bar matching AppShell.tsx */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
        {primary.map((item) => {
          const active = matchesPath(pathname, item.href, item.exact);
          const Icon = item.icon;
          return (
            <Pressable
              key={item.href}
              onPress={() => router.replace(item.href as never)}
              style={styles.tabSlot}
            >
              {active ? <View style={styles.activeTopBar} /> : null}
              <Icon
                size={19}
                color={active ? COLORS.brand : COLORS.textMuted}
                strokeWidth={active ? 2.4 : 2}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                {item.shortLabel}
              </Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setMoreOpen(true)} style={styles.tabSlot}>
          <MoreHorizontal size={20} color={COLORS.textSecondary} />
          <Text style={styles.tabLabel}>More</Text>
        </Pressable>
      </View>

      {/* "More" bottom sheet matching AppShell.tsx */}
      <Sheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={AREA_TITLE[area]}
        footer={
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ExternalLink size={14} color={COLORS.text} />}
              onPress={() => {
                setMoreOpen(false);
                router.push("/(public)" as never);
              }}
              style={{ flex: 1 }}
              fullWidth
            >
              Public Site
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<LogOut size={14} color={COLORS.white} />}
              onPress={handleSignOut}
              style={{ flex: 1 }}
              fullWidth
            >
              Sign out
            </Button>
          </View>
        }
      >
        <View style={{ gap: 18 }}>
          <View style={styles.profileBox}>
            <Avatar name={displayName} src={user?.photoURL || firebaseUser?.photoURL} size="md" />
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.profileEmail} numberOfLines={1}>{firebaseUser?.email}</Text>
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.sheetSectionLbl}>ALL SECTIONS</Text>
            <View style={styles.grid2}>
              {items.map((item) => {
                const active = matchesPath(pathname, item.href, item.exact);
                const Icon = item.icon;
                return (
                  <Pressable
                    key={item.href}
                    onPress={() => {
                      setMoreOpen(false);
                      router.replace(item.href as never);
                    }}
                    style={[styles.sheetTile, active && styles.sheetTileActive]}
                  >
                    <Icon size={16} color={active ? COLORS.brand : COLORS.slate700} />
                    <Text style={[styles.sheetTileText, active && { color: COLORS.brand }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {workspaces.length > 1 ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.sheetSectionLbl}>SWITCH WORKSPACE</Text>
              <View style={styles.grid2}>
                {workspaces.map((ws) => {
                  const Icon = ws.icon;
                  const active = ws.id === area;
                  return (
                    <Pressable
                      key={ws.id}
                      onPress={() => {
                        setMoreOpen(false);
                        router.replace(ws.href as never);
                      }}
                      style={[
                        styles.sheetTile,
                        { backgroundColor: active ? COLORS.brand50 : COLORS.white, borderWidth: 1.5, borderColor: active ? COLORS.brand200 : COLORS.border },
                      ]}
                    >
                      <Icon size={15} color={active ? COLORS.brand : COLORS.slate700} />
                      <Text style={[styles.sheetTileText, active && { color: COLORS.brand }]} numberOfLines={1}>
                        {ws.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Sheet>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 9,
    gap: 6,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 7, flex: 1, minWidth: 0 },
  logoTile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  wordmark: { fontFamily: FONTS.displayExtra, fontSize: 13.5, color: COLORS.text, lineHeight: 16 },
  areaLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 8.5,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: COLORS.brand,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 },
  profileTopBtn: {
    width: 32,
    height: 32,
    borderRadius: 99,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: COLORS.borderSoft,
    backgroundColor: COLORS.white,
    overflow: "hidden",
    flexShrink: 0,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surface3,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    flexShrink: 0,
  },
  switchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    height: 30,
    paddingHorizontal: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: "rgba(21,101,216,0.45)",
    backgroundColor: COLORS.white,
    flexShrink: 0,
  },
  switchText: { fontFamily: FONTS.bodyBold, fontSize: 10.5, color: COLORS.text },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 99,
    backgroundColor: COLORS.brand,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  bellBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 9, color: COLORS.white },
  main: { flex: 1 },
  bottomBar: {
    flexDirection: "row",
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
  activeTopBar: {
    position: "absolute",
    top: -6,
    width: 32,
    height: 3.5,
    borderRadius: 99,
    backgroundColor: COLORS.brand,
  },
  tabLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.textMuted },
  tabLabelActive: { fontFamily: FONTS.bodyBold, color: COLORS.brand },
  profileBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileName: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.text },
  profileEmail: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  sheetSectionLbl: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: COLORS.textSubtle,
  },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sheetTile: {
    width: "47.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgApp,
    minHeight: 44,
  },
  sheetTileActive: { backgroundColor: COLORS.brand50 },
  sheetTileText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.slate700, flex: 1 },
});
