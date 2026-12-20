import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, ConfirmDialog, Field, Input, PageHeader, StatCard, StatusBadge, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Lightweight Admin Payments & Payouts view.
 * Uses bounded Firestore queries (limit 100) to keep mobile memory/data light!
 */
export default function AdminPaymentsScreen() {
  const toast = useToast();
  const [tab, setTab] = useState<"payouts" | "txns">("payouts");
  const { data: payments } = useLiveQuery<Record<string, unknown>>(
    ["admin-payments-lite"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.PAYMENTS), orderBy("createdAt", "desc"), limit(100)) : null
  );
  const { data: hackathons } = useLiveQuery<Record<string, unknown>>(
    ["admin-payout-hacks"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.HACKATHONS), orderBy("updatedAt", "desc"), limit(50)) : null
  );

  const [settleTarget, setSettleTarget] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [amountInr, setAmountInr] = useState("");

  const gross = (payments ?? [])
    .filter((p) => p.status === "captured")
    .reduce((s, p) => s + Number(p.amountInPaise || p.amount || 0), 0);
  const fee = Math.round(gross * 0.02);
  const net = gross - fee;

  async function settle() {
    if (!settleTarget || !utr.trim()) return toast.error("UTR reference is required.");
    try {
      await api("/api/admin/payouts/settle", {
        method: "POST",
        body: {
          hackathonId: settleTarget,
          amountInPaise: Math.round(Number(amountInr || 0) * 100),
          reference: utr.trim(),
        },
      });
      toast.success("Settlement recorded!");
      setSettleTarget(null);
      setUtr("");
      setAmountInr("");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Payments & Payouts" />
      <View style={styles.kpiGrid}>
        <StatCard label="Volume" value={formatPaise(gross, "INR")} tone="blue" style={{ width: "47.5%" }} />
        <StatCard label="98% Net" value={formatPaise(net, "INR")} tone="green" style={{ width: "47.5%" }} />
        <StatCard label="2% Fee" value={formatPaise(fee, "INR")} tone="violet" style={{ width: "47.5%" }} />
        <StatCard label="Txns" value={(payments ?? []).length} tone="amber" style={{ width: "47.5%" }} />
      </View>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "payouts", label: "Settlements" },
          { key: "txns", label: "Transactions" },
        ]}
      />

      {tab === "payouts" ? (
        (hackathons ?? []).slice(0, 20).map((h) => (
          <Card key={String(h.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title} numberOfLines={1}>{String(h.name || "Hackathon")}</Text>
              <StatusBadge status={String(h.status || "live")} />
            </View>
            <Button variant="primary" size="sm" onPress={() => setSettleTarget(String(h.id))}>Mark Settled</Button>
          </Card>
        ))
      ) : (
        (payments ?? []).map((p) => (
          <Card key={String(p.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.mono}>{String(p.razorpayPaymentId || p.id)}</Text>
              <StatusBadge status={String(p.status || "captured")} />
            </View>
            <Text style={styles.meta}>{formatPaise(Number(p.amountInPaise || p.amount || 0), "INR")}</Text>
          </Card>
        ))
      )}

      <ConfirmDialog open={Boolean(settleTarget)} onClose={() => setSettleTarget(null)} onConfirm={settle} title="Record Payout Settlement" confirmLabel="Record">
        <View style={{ gap: 10 }}>
          <Field label="Amount (INR)" required><Input value={amountInr} onChangeText={setAmountInr} keyboardType="number-pad" /></Field>
          <Field label="UTR / Bank Reference" required><Input value={utr} onChangeText={setUtr} /></Field>
        </View>
      </ConfirmDialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { padding: 14, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  mono: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.brand, flex: 1 },
  meta: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.heading },
});
