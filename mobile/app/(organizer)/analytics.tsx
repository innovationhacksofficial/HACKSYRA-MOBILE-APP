import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import { collection, limit, query, where } from "firebase/firestore";
import { BarChart3, CheckCircle2, CreditCard, Send, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { Card, PageHeader, SelectPicker, StatCard } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useMyHackathons } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Lightweight Organizer Analytics with pure react-native-svg bars (zero Recharts bloat!).
 */
export default function OrganizerAnalyticsScreen() {
  const { firebaseUser, isSuperAdmin } = useAuth();
  const uid = firebaseUser?.uid;
  const { data: events } = useMyHackathons(uid, isSuperAdmin);
  const [selectedId, setSelectedId] = useState("all");

  const { data: regs } = useLiveQuery<Record<string, unknown>>(
    ["an-regs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("organizerId", "==", uid), limit(300)) : null
  );
  const { data: subs } = useLiveQuery<Record<string, unknown>>(
    ["an-subs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.SUBMISSIONS), where("organizerId", "==", uid), limit(300)) : null
  );
  const { data: orders } = useLiveQuery<Record<string, unknown>>(
    ["an-orders", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.ORDERS), where("organizerId", "==", uid), limit(300)) : null
  );

  const fRegs = useMemo(() => (regs ?? []).filter((r) => selectedId === "all" || r.hackathonId === selectedId), [regs, selectedId]);
  const fSubs = useMemo(() => (subs ?? []).filter((s) => selectedId === "all" || s.hackathonId === selectedId), [subs, selectedId]);
  const fOrders = useMemo(() => (orders ?? []).filter((o) => o.status === "paid" && (selectedId === "all" || o.hackathonId === selectedId)), [orders, selectedId]);

  const checkedIn = fRegs.filter((r) => Boolean(r.checkedIn)).length;
  const revenue = fOrders.reduce((s, o) => s + Number(o.totalInPaise || o.amountInPaise || 0), 0);

  const bars = useMemo(() => {
    return (events ?? []).slice(0, 6).map((e) => ({
      name: (e.name || "Event").slice(0, 8),
      reg: (regs ?? []).filter((r) => r.hackathonId === e.id).length,
      sub: (subs ?? []).filter((s) => s.hackathonId === e.id).length,
    }));
  }, [events, regs, subs]);
  const maxVal = Math.max(1, ...bars.map((b) => Math.max(b.reg, b.sub)));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader title="Live Analytics" />
      <SelectPicker
        value={selectedId}
        onChange={setSelectedId}
        options={[
          { label: "All my hackathons", value: "all" },
          ...(events ?? []).map((e) => ({ label: e.name || e.id, value: e.id })),
        ]}
      />

      <View style={styles.kpiGrid}>
        <StatCard label="Registrations" value={fRegs.length} tone="blue" icon={<Users size={16} color={COLORS.brand} />} style={{ width: "47.5%" }} />
        <StatCard label="Checked In" value={checkedIn} hint={fRegs.length ? `${Math.round((checkedIn / fRegs.length) * 100)}%` : "0%"} tone="green" icon={<CheckCircle2 size={16} color={COLORS.emerald} />} style={{ width: "47.5%" }} />
        <StatCard label="Submissions" value={fSubs.length} tone="violet" icon={<Send size={16} color={COLORS.indigo} />} style={{ width: "47.5%" }} />
        <StatCard label="Ticket Revenue" value={formatPaise(revenue, "INR")} tone="amber" icon={<CreditCard size={16} color={COLORS.amber} />} style={{ width: "47.5%" }} />
      </View>

      <Card style={styles.chartCard}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <BarChart3 size={16} color={COLORS.brand} />
          <Text style={styles.chartTitle}>Registrations vs Submissions</Text>
        </View>
        {bars.length > 0 ? (
          <Svg width="100%" height={180} viewBox="0 0 320 180">
            {bars.map((b, i) => {
              const x = 18 + i * 50;
              const rH = Math.max(4, (b.reg / maxVal) * 120);
              const sH = Math.max(4, (b.sub / maxVal) * 120);
              return (
                <React.Fragment key={i}>
                  <Rect x={x} y={140 - rH} width={16} height={rH} rx={4} fill={COLORS.brand} />
                  <Rect x={x + 19} y={140 - sH} width={16} height={sH} rx={4} fill={COLORS.emerald} />
                  <SvgText x={x + 17} y={160} fontSize={9} fill={COLORS.textSecondary} textAnchor="middle">
                    {b.name}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        ) : null}
        <View style={{ flexDirection: "row", gap: 14 }}>
          <View style={styles.legendRow}><View style={[styles.dot, { backgroundColor: COLORS.brand }]} /><Text style={styles.legendLbl}>Registrations</Text></View>
          <View style={styles.legendRow}><View style={[styles.dot, { backgroundColor: COLORS.emerald }]} /><Text style={styles.legendLbl}>Submissions</Text></View>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chartCard: { padding: 16, gap: 12 },
  chartTitle: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  legendLbl: { fontFamily: FONTS.bodySemi, fontSize: 11.5, color: COLORS.textSecondary },
});
