import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { Award, Code2, Rocket, Trophy, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { HackathonCard } from "@/components/HackathonCard";
import { Badge, Button, Card, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useListedHackathons, useNotifications } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function DashboardOverviewScreen() {
  const router = useRouter();
  const { firebaseUser, user } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: regs } = useLiveQuery<Record<string, unknown>>(
    ["my-regs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", uid)) : null
  );
  const { data: teams } = useLiveQuery<Record<string, unknown>>(
    ["my-teams", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.TEAMS), where("memberIds", "array-contains", uid)) : null
  );
  const { data: projects } = useLiveQuery<Record<string, unknown>>(
    ["my-projects", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.PROJECTS), where("memberIds", "array-contains", uid)) : null
  );
  const { data: submissions } = useLiveQuery<Record<string, unknown>>(
    ["my-subs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.SUBMISSIONS), where("memberIds", "array-contains", uid)) : null
  );
  const { data: certs } = useLiveQuery<Record<string, unknown>>(
    ["my-certs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.CERTIFICATES), where("userId", "==", uid)) : null
  );
  const { data: notifs } = useNotifications(uid, 6);
  const { data: recommended } = useListedHackathons({ limit: 3 });

  const unread = (notifs ?? []).filter((n) => !n.isRead).length;
  const activeRegs = (regs ?? []).filter((r) => r.status !== "cancelled");
  const displayName = user?.displayName || firebaseUser?.displayName || "Builder";
  const needsOnboarding = user && (!user.skills?.length || !user.bio);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title={`Welcome back, ${displayName.split(" ")[0]}`}
        subtitle="Track your hackathons, teams, submissions & passes."
        actions={
          <>
            <Button variant="secondary" size="sm" onPress={() => router.push("/(public)/hackathons" as never)}>Explore</Button>
            <Button variant="primary" size="sm" onPress={() => router.push("/(dashboard)/projects" as never)}>New Project</Button>
          </>
        }
      />

      {needsOnboarding ? (
        <Card style={styles.onboardBanner} onPress={() => router.push("/onboarding" as never)}>
          <Rocket size={20} color={COLORS.brand} />
          <View style={{ flex: 1 }}>
            <Text style={styles.obTitle}>Complete your builder profile</Text>
            <Text style={styles.obSub}>Add skills &amp; bio to unlock better team matches.</Text>
          </View>
        </Card>
      ) : null}

      <View style={styles.kpiGrid}>
        <StatCard label="Events" value={activeRegs.length} tone="blue" icon={<Trophy size={17} color={COLORS.brand} />} style={{ width: "47.5%" }} />
        <StatCard label="My Teams" value={(teams ?? []).length} tone="green" icon={<Users size={17} color={COLORS.emerald} />} style={{ width: "47.5%" }} />
        <StatCard label="Projects" value={(projects ?? []).length} hint={`${(submissions ?? []).length} submitted`} tone="violet" icon={<Code2 size={17} color={COLORS.indigo} />} style={{ width: "47.5%" }} />
        <StatCard label="Certificates" value={(certs ?? []).length} hint={unread ? `${unread} unread alerts` : "All caught up"} tone="amber" icon={<Award size={17} color={COLORS.amber} />} style={{ width: "47.5%" }} />
      </View>

      {activeRegs.length > 0 ? (
        <Card style={styles.section}>
          <Text style={styles.secTitle}>Active Hackathons</Text>
          {activeRegs.slice(0, 4).map((r) => (
            <View key={String(r.id)} style={styles.regRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{String(r.hackathonName || "Hackathon")}</Text>
                <StatusBadge status={String(r.status || "confirmed")} />
              </View>
              <Button variant="secondary" size="sm" onPress={() => router.push("/(dashboard)/tickets" as never)}>Ticket</Button>
            </View>
          ))}
        </Card>
      ) : null}

      {(teams ?? []).length > 0 ? (
        <Card style={styles.section}>
          <Text style={styles.secTitle}>Your Teams</Text>
          {(teams ?? []).slice(0, 4).map((t) => (
            <View key={String(t.id)} style={styles.regRow}>
              <Text style={styles.rowTitle} numberOfLines={1}>{String(t.name || "Team")}</Text>
              <Badge tone="blue">{Array.isArray(t.memberIds) ? t.memberIds.length : 1}/{String(t.maxSize || 4)}</Badge>
            </View>
          ))}
        </Card>
      ) : null}

      <LinearGradient colors={["#EEF4FF", "#FFFFFF"]} style={styles.hostCard}>
        <Text style={styles.secTitle}>Want to host an event?</Text>
        <Text style={styles.obSub}>Launch your hackathon in 8 quick steps with QR check-in &amp; blind judging.</Text>
        <Button variant="primary" size="sm" onPress={() => router.push("/(organizer)/create" as never)}>Open Organizer Wizard</Button>
      </LinearGradient>

      {(recommended ?? []).length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.secTitle}>Recommended Live Hackathons</Text>
          {(recommended ?? []).map((h) => <HackathonCard key={h.id} hackathon={h} variant="row" />)}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  onboardBanner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: COLORS.brand50, borderColor: COLORS.brand200 },
  obTitle: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  obSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  section: { padding: 16, gap: 10 },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  regRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  rowTitle: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading, flex: 1 },
  hostCard: { padding: 18, borderRadius: 28, borderWidth: 2, borderColor: COLORS.brand200, gap: 8 },
});
