import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, limit, query, where } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
import { Award, User } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import type { UserProfile } from "@shared/types";
import { Avatar, Badge, Button, Card, CardSkeleton, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openExternalUrl } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();

  const { data: rows, isLoading } = useLiveQuery<UserProfile>(
    ["profile", username],
    username && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.USER_PROFILES), where("username", "==", username), where("isPublic", "==", true), limit(1))
      : null
  );
  const profile = rows?.[0] ?? null;

  const { data: projData } = useQuery({
    queryKey: ["profile-projects", username],
    enabled: Boolean(username),
    queryFn: () => api<{ projects?: { id: string; title: string; tagline?: string }[]; certificates?: { serial: string; hackathonName?: string }[] }>(`/api/profiles/${encodeURIComponent(username)}/projects`),
  });

  if (isLoading) return <View style={styles.pad}><CardSkeleton label="Loading profile..." /></View>;
  if (!profile) return <View style={styles.pad}><EmptyState icon={<User size={24} color={COLORS.brand} />} title="Profile not found" /></View>;

  async function handleFollow() {
    if (!firebaseUser) return toast.info("Sign in to follow builders.");
    try {
      await api("/api/follows", { method: "POST", body: { targetId: profile!.uid, targetType: "user" } });
      toast.success("Follow status updated!");
    } catch {
      toast.error("Could not update follow.");
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <Card style={styles.headCard}>
        <Avatar name={profile.displayName || profile.username || "B"} src={profile.photoURL} size="xl" />
        <Text style={styles.name}>{profile.displayName || profile.username}</Text>
        <Text style={styles.handle}>@{profile.username}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
          {profile.userType ? <Badge tone="blue">{profile.userType}</Badge> : null}
          {profile.lookingForTeam ? <Badge tone="green">Looking for Team</Badge> : null}
        </View>
        {(profile.college || profile.country) ? (
          <Text style={styles.meta}>{[profile.college, profile.country].filter(Boolean).join(" · ")}</Text>
        ) : null}
        <Button variant="primary" size="sm" onPress={handleFollow}>Follow</Button>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
          {(profile.socialLinks ?? []).slice(0, 3).map((s) => (
            <Button key={s.platform} variant="secondary" size="sm" onPress={() => openExternalUrl(s.url)}>
              {s.platform}
            </Button>
          ))}
        </View>
      </Card>

      {profile.bio ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>About</Text>
          <Text style={styles.bodyText}>{profile.bio}</Text>
        </Card>
      ) : null}

      {(profile.skills ?? []).length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Skills &amp; Stack</Text>
          <View style={styles.chips}>
            {(profile.skills ?? []).map((s) => (
              <View key={s} style={styles.chip}><Text style={styles.chipText}>{s}</Text></View>
            ))}
          </View>
        </Card>
      ) : null}

      {(projData?.projects ?? []).length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Projects</Text>
          {(projData?.projects ?? []).map((p) => (
            <Button key={p.id} variant="secondary" fullWidth onPress={() => router.push(`/(public)/projects/${p.id}` as never)}>
              {p.title}
            </Button>
          ))}
        </Card>
      ) : null}

      {(projData?.certificates ?? []).length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Verified Certificates</Text>
          {(projData?.certificates ?? []).map((c) => (
            <Button
              key={c.serial}
              variant="outline"
              fullWidth
              leftIcon={<Award size={14} color={COLORS.amber} />}
              onPress={() => router.push(`/(public)/verify/${c.serial}` as never)}
            >
              {c.hackathonName || c.serial}
            </Button>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  headCard: { padding: 22, alignItems: "center", gap: 8 },
  name: { fontFamily: FONTS.displayExtra, fontSize: 21, color: COLORS.heading },
  handle: { fontFamily: FONTS.mono, fontSize: 12.5, color: COLORS.textMuted },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 12.5, color: COLORS.textSecondary },
  card: { padding: 16, gap: 10 },
  secTitle: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  bodyText: { fontFamily: FONTS.body, fontSize: 13.5, lineHeight: 20, color: COLORS.slate700 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill, backgroundColor: COLORS.brand50, borderWidth: 1, borderColor: COLORS.brand200 },
  chipText: { fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.brand },
});
