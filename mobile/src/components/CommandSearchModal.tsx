import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { Compass, Globe, Search, Trophy, User, X } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import type { Hackathon, Project, UserProfile } from "@shared/types";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { Modal } from "react-native";

const RECENT_KEY = "hacksyra_recent_searches";
const LOGO = require("../../assets/ih_logo.png");

export function CommandSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { firebaseUser } = useAuth();
  const [term, setTerm] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (!open) return;
    AsyncStorage.getItem(RECENT_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string")) {
            setRecent(parsed.slice(0, 5));
          }
        }
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open || !firebaseReady()) return;
    const t = setTimeout(async () => {
      try {
        const [hSnap, pSnap, uSnap] = await Promise.all([
          getDocs(query(collection(clientDb(), COLLECTIONS.HACKATHONS), where("isListed", "==", true), limit(40))),
          firebaseUser
            ? getDocs(query(collection(clientDb(), COLLECTIONS.PROJECTS), where("memberIds", "array-contains", firebaseUser.uid), limit(20)))
            : Promise.resolve(null),
          getDocs(query(collection(clientDb(), COLLECTIONS.USER_PROFILES), where("isPublic", "==", true), limit(30))),
        ]);
        setHackathons(hSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Hackathon));
        setProjects(pSnap ? pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Project) : []);
        setProfiles(uSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Record<string, unknown>) }) as unknown as UserProfile));
      } catch {
        // Ignore offline errors inside quick search
      }
    }, 180);
    return () => clearTimeout(t);
  }, [open, firebaseUser]);

  const q = term.trim().toLowerCase();
  const fH = q ? hackathons.filter((h) => `${h.name} ${h.tagline || ""} ${h.category || ""}`.toLowerCase().includes(q)).slice(0, 6) : [];
  const fP = q ? projects.filter((p) => `${p.title} ${p.tagline || ""}`.toLowerCase().includes(q)).slice(0, 4) : [];
  const fU = q ? profiles.filter((u) => `${u.displayName || ""} ${u.username || ""}`.toLowerCase().includes(q)).slice(0, 4) : [];

  function saveRecent(s: string) {
    const clean = s.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r !== clean)].slice(0, 5);
    setRecent(next);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
  }

  function go(href: string) {
    if (q) saveRecent(term);
    onClose();
    router.push(href as never);
  }

  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}>
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <Input
              autoFocus
              value={term}
              onChangeText={setTerm}
              placeholder="Search hackathons, projects, builders..."
              leftIcon={<Search size={17} color={COLORS.brand} />}
              rightIcon={
                term ? (
                  <Pressable hitSlop={8} onPress={() => setTerm("")}>
                    <X size={16} color={COLORS.textMuted} />
                  </Pressable>
                ) : null
              }
            />
          </View>
          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} contentContainerStyle={{ padding: 16, gap: 18 }}>
          {!q ? (
            <>
              {recent.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>RECENT SEARCHES</Text>
                  <View style={styles.chipWrap}>
                    {recent.map((r) => (
                      <Pressable key={r} onPress={() => setTerm(r)} style={styles.chip}>
                        <Text style={styles.chipText}>{r}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionTitle}>QUICK JUMP</Text>
                <View style={styles.quickGrid}>
                  {[
                    { label: "Hackathons", href: "/(public)/hackathons", icon: Compass },
                    { label: "Projects", href: "/(public)/projects", icon: Globe },
                    { label: "Leaderboard", href: "/(public)/leaderboard", icon: Trophy },
                    { label: "Builders", href: "/(public)/builders", icon: User },
                  ].map((item) => (
                    <Pressable key={item.label} onPress={() => go(item.href)} style={styles.quickTile}>
                      <item.icon size={18} color={COLORS.brand} />
                      <Text style={styles.quickLabel}>{item.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          ) : (
            <>
              {fH.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>HACKATHONS</Text>
                  {fH.map((h) => (
                    <Pressable key={h.id} onPress={() => go(`/(public)/hackathons/${h.slug || h.id}`)} style={styles.resultRow}>
                      <Image source={h.logoImage || h.coverImage ? { uri: h.logoImage || h.coverImage } : LOGO} style={styles.resultImg} contentFit="cover" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resultTitle} numberOfLines={1}>{h.name}</Text>
                        <Text style={styles.resultSub} numberOfLines={1}>{h.tagline || h.mode || "Hackathon"}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {fP.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>MY PROJECTS</Text>
                  {fP.map((p) => (
                    <Pressable key={p.id} onPress={() => go(`/(public)/projects/${p.id}`)} style={styles.resultRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resultTitle} numberOfLines={1}>{p.title}</Text>
                        <Text style={styles.resultSub} numberOfLines={1}>{p.tagline || "Project"}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {fU.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.sectionTitle}>BUILDERS</Text>
                  {fU.map((u) => (
                    <Pressable key={u.uid} onPress={() => go(`/(public)/u/${u.username}`)} style={styles.resultRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resultTitle} numberOfLines={1}>{u.displayName || u.username}</Text>
                        <Text style={styles.resultSub}>@{u.username}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {fH.length === 0 && fP.length === 0 && fU.length === 0 ? (
                <Text style={styles.emptyText}>No matches for &ldquo;{term}&rdquo;</Text>
              ) : null}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cancelBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  cancelText: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.brand },
  sectionTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.brand50,
    borderWidth: 1,
    borderColor: COLORS.brand200,
  },
  chipText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.brand },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickTile: {
    width: "47.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1.5,
    borderColor: COLORS.borderSoft,
  },
  quickLabel: { flexShrink: 1, fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgApp,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultImg: { width: 40, height: 40, borderRadius: 10, backgroundColor: COLORS.white },
  resultTitle: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.heading },
  resultSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  emptyText: { fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.textMuted, textAlign: "center", marginTop: 32 },
});
