import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, limit, query, where } from "firebase/firestore";
import { CreditCard, Download } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, ConfirmDialog, EmptyState, Field, Input, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { exportCsvFile } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerPaymentsScreen() {
  const toast = useToast();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: orders } = useLiveQuery<Record<string, unknown>>(
    ["org-pay-orders", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () =>
          isSuperAdmin
            ? query(collection(clientDb(), COLLECTIONS.ORDERS), limit(200))
            : query(collection(clientDb(), COLLECTIONS.ORDERS), where("organizerId", "==", uid), limit(200))
      : null
  );

  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const regOrders = (orders ?? []).filter((o) => o.kind === "registration");
  const gross = regOrders.filter((o) => o.status === "paid").reduce((s, o) => s + Number(o.totalInPaise || o.amountInPaise || 0), 0);
  const net = Math.round(gross * 0.98);

  async function doRefund() {
    if (!refundOrderId || !reason.trim()) return toast.error("Refund reason is required.");
    try {
      await api("/api/payments/refund", { method: "POST", body: { orderId: refundOrderId, reason: reason.trim() } });
      setRefundOrderId(null);
      setReason("");
      toast.success("Refund initiated.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Event Payments"
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download size={14} color={COLORS.brand} />}
            onPress={() =>
              exportCsvFile(
                "organizer-payments.csv",
                ["Order", "Hackathon", "Amount", "Status"],
                regOrders.map((o) => [o.orderNumber || o.id, o.hackathonName || "", Number(o.totalInPaise || 0) / 100, o.status || ""])
              )
            }
          >
            CSV
          </Button>
        }
      />

      <View style={{ flexDirection: "row", gap: 10 }}>
        <StatCard label="Gross" value={formatPaise(gross, "INR")} tone="blue" style={{ flex: 1 }} />
        <StatCard label="98% Net" value={formatPaise(net, "INR")} tone="green" style={{ flex: 1 }} />
      </View>

      {regOrders.length === 0 ? (
        <EmptyState icon={<CreditCard size={22} color={COLORS.brand} />} title="No ticket payments yet" />
      ) : (
        regOrders.map((o) => (
          <Card key={String(o.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{String(o.hackathonName || "Registration")}</Text>
              <StatusBadge status={String(o.status || "paid")} />
            </View>
            <Text style={styles.meta}>{String(o.orderNumber || o.id)} · {formatPaise(Number(o.totalInPaise || 0), "INR")}</Text>
            {o.status === "paid" ? (
              <Button variant="danger" size="sm" onPress={() => setRefundOrderId(String(o.id))}>Refund</Button>
            ) : null}
          </Card>
        ))
      )}

      <ConfirmDialog
        open={Boolean(refundOrderId)}
        onClose={() => setRefundOrderId(null)}
        onConfirm={doRefund}
        danger
        title="Issue Razorpay Refund"
        confirmLabel="Refund"
      >
        <Field label="Reason" required>
          <Input value={reason} onChangeText={setReason} placeholder="Enter refund reason..." />
        </Field>
      </ConfirmDialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.textSecondary },
});
