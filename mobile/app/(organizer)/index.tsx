import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, limit, query, where } from "firebase/firestore";
import { BarChart3, Gavel, Megaphone, Plus, QrCode, Send, Trophy, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { Button, Card, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useMyHackathons } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerOverviewScreen() {
  const router = useRouter();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: events } = useMyHackathons(uid, isSuperAdmin);
  const { data: regs } = useLiveQuery<Record<string, unknown>>(
    ["org-regs", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () => isSuperAdmin ? query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), limit(100)) : query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("organizerId", "==", uid), limit(100))
      : null
  );
  const { data: orders } = useLiveQuery<Record<string, unknown>>(
    ["org-orders", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () => isSuperAdmin ? query(collection(clientDb(), COLLECTIONS.ORDERS), limit(100)) : query(collection(clientDb(), COLLECTIONS.ORDERS), where("organizerId", "==", uid), limit(100))
      : null
  );
  const { data: subs } = useLiveQuery<Record<string, unknown>>(
    ["org-subs", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () => isSuperAdmin ? query(collection(clientDb(), COLLECTIONS.SUBMISSIONS), limit(100)) : query(collection(clientDb(), COLLECTIONS.SUBMISSIONS), where("organizerId", "==", uid), limit(100))
      : null
  );

  const revenuePaise = (orders ?? [])
    .filter((o) => o.kind === "registration" && o.status === "paid")
    .reduce((sum, o) => sum + Number(o.totalInPaise || o.amountInPaise || 0), 0);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="Organizer Console"
        subtitle="Host events, check in attendees & publish winners."
        actions={
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} color={COLORS.white} />} onPress={() => router.push("/(organizer)/create" as never)}>
            Host Hackathon
          </Button>
        }
      />

      <View style={styles.kpiGrid}>
        <StatCard label="My Events" value={(events ?? []).length} tone="blue" icon={<Trophy size={16} color={COLORS.brand} />} style={{ width: "47.5%" }} />
        <StatCard label="Registrations" value={(regs ?? []).length} tone="green" icon={<Users size={16} color={COLORS.emerald} />} style={{ width: "47.5%" }} />
        <StatCard label="Revenue" value={formatPaise(revenuePaise, "INR")} tone="amber" icon={<BarChart3 size={16} color={COLORS.amber} />} style={{ width: "47.5%" }} />
        <StatCard label="Submissions" value={(subs ?? []).length} tone="violet" icon={<Send size={16} color={COLORS.indigo} />} style={{ width: "47.5%" }} />
      </View>

      <View style={styles.kpiGrid}>
        {[
          { label: "QR Check-In", icon: QrCode, href: "/(organizer)/participants" },
          { label: "Announcements", icon: Megaphone, href: "/(organizer)/announcements" },
          { label: "Judging", icon: Gavel, href: "/(organizer)/judging" },
          { label: "Analytics", icon: BarChart3, href: "/(organizer)/analytics" },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Card key={q.label} style={styles.quickTile} onPress={() => router.push(q.href as never)}>
              <Icon size={20} color={COLORS.brand} />
              <Text style={styles.quickLbl}>{q.label}</Text>
            </Card>
          );
        })}
      </View>

      <Text style={styles.secTitle}>Your Hackathons</Text>
      {(events ?? []).slice(0, 6).map((h) => (
        <Card key={h.id} style={styles.eventCard}>
          <View style={styles.rowTop}>
            <Text style={styles.eventTitle} numberOfLines={1}>{h.name || "Untitled Draft"}</Text>
            <StatusBadge status={h.status} />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button variant="secondary" size="sm" onPress={() => router.push({ pathname: "/(organizer)/create", params: { id: h.id } } as never)}>Edit</Button>
            <Button variant="secondary" size="sm" onPress={() => router.push("/(organizer)/participants" as never)}>People</Button>
            <Button variant="primary" size="sm" onPress={() => router.push("/(organizer)/judging" as never)}>Judging</Button>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickTile: { width: "47.5%", padding: 16, alignItems: "center", gap: 8 },
  quickLbl: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.heading },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  eventCard: { padding: 16, gap: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  eventTitle: { flex: 1, fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
});
