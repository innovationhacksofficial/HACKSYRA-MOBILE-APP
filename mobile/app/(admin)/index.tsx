import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { ClipboardCheck, CreditCard, Flag, ShieldCheck, Trophy, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { Button, Card, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { usePlatformStats } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { data: stats } = usePlatformStats();
  const { data: queue } = useLiveQuery<Record<string, unknown>>(
    ["admin-pending-queue"],
    firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.HACKATHONS), where("status", "in", ["pending_review", "more_info_required"]), limit(6))
      : null
  );
  const { data: audits } = useLiveQuery<Record<string, unknown>>(
    ["admin-recent-audit"],
    firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.AUDIT_LOGS), orderBy("createdAt", "desc"), limit(8))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="Platform Admin"
        subtitle="Review, govern & settle hackathons."
        actions={
          <>
            <Button variant="primary" size="sm" onPress={() => router.push("/(admin)/reviews" as never)}>
              Review Queue ({(queue ?? []).length})
            </Button>
            <Button variant="secondary" size="sm" onPress={() => router.push("/(admin)/payments" as never)}>
              Payouts
            </Button>
          </>
        }
      />

      <View style={styles.kpiGrid}>
        <StatCard label="Pending Reviews" value={(queue ?? []).length} tone="amber" icon={<ClipboardCheck size={16} color={COLORS.amber} />} style={{ width: "47.5%" }} />
        <StatCard label="Live Events" value={stats?.liveHackathons ?? 0} tone="green" icon={<Trophy size={16} color={COLORS.emerald} />} style={{ width: "47.5%" }} />
        <StatCard label="Total Users" value={stats?.users ?? 0} tone="blue" icon={<Users size={16} color={COLORS.brand} />} style={{ width: "47.5%" }} />
        <StatCard label="Listing Revenue" value={formatPaise(stats?.listingFeeRevenueInPaise ?? 0, "INR")} tone="violet" icon={<CreditCard size={16} color={COLORS.indigo} />} style={{ width: "47.5%" }} />
        <StatCard label="Open Reports" value={stats?.openReports ?? 0} tone="red" icon={<Flag size={16} color={COLORS.red} />} style={{ width: "47.5%" }} />
        <StatCard label="Total Events" value={stats?.totalHackathons ?? 0} tone="blue" icon={<ShieldCheck size={16} color={COLORS.brand} />} style={{ width: "47.5%" }} />
      </View>

      {(queue ?? []).length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Awaiting Approval</Text>
          {(queue ?? []).map((h) => (
            <View key={String(h.id)} style={styles.row}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{String(h.name || "Untitled")}</Text>
                <StatusBadge status={String(h.status || "pending_review")} />
              </View>
              <Button variant="secondary" size="sm" onPress={() => router.push(`/(admin)/reviews/${h.id}` as never)}>Inspect</Button>
            </View>
          ))}
        </Card>
      ) : null}

      {(audits ?? []).length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Recent Audit Log</Text>
          {(audits ?? []).map((a) => (
            <View key={String(a.id)} style={styles.auditRow}>
              <Text style={styles.mono}>{String(a.action || "event")}</Text>
              <Text style={styles.meta} numberOfLines={1}>{String(a.actorEmail || a.actorId || "")}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { padding: 16, gap: 10 },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  rowTitle: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  auditRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: COLORS.border },
  mono: { fontFamily: FONTS.monoBold, fontSize: 11.5, color: COLORS.brand },
  meta: { fontFamily: FONTS.body, fontSize: 11.5, color: COLORS.textMuted, flex: 1, textAlign: "right" },
});
