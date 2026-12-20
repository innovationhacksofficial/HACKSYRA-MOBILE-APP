import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, orderBy, query } from "firebase/firestore";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { QrDisplay } from "@/components/QrDisplay";
import { Button, Card, CardSkeleton, PageHeader, Sheet, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminOrganizationsScreen() {
  const toast = useToast();
  const [inspect, setInspect] = useState<Record<string, unknown> | null>(null);
  const { data: orgs, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-orgs"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.ORGANIZATIONS), orderBy("updatedAt", "desc")) : null
  );

  async function verify(id: string, status: "verified" | "more_info_required" | "rejected") {
    try {
      await api(`/api/admin/organizations/${id}/verify`, { method: "POST", body: { status } });
      toast.success(`Organization marked ${status}`);
      setInspect(null);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  const payout = (inspect?.payoutDetails || {}) as Record<string, string>;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Organizations" />
      {isLoading ? (
        <CardSkeleton />
      ) : (
        (orgs ?? []).map((o) => (
          <Card key={String(o.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{String(o.name || "Organization")}</Text>
              <StatusBadge status={String(o.verificationStatus || "pending")} />
            </View>
            <Text style={styles.meta}>{String(o.email || o.ownerId || "")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              <Button variant="secondary" size="sm" onPress={() => setInspect(o)}>Details</Button>
              <Button variant="primary" size="sm" onPress={() => verify(String(o.id), "verified")}>Approve</Button>
              <Button variant="danger" size="sm" onPress={() => verify(String(o.id), "rejected")}>Reject</Button>
            </View>
          </Card>
        ))
      )}

      <Sheet open={Boolean(inspect)} onClose={() => setInspect(null)} title={String(inspect?.name || "Organization")}>
        <View style={{ gap: 10, alignItems: "center" }}>
          <Text style={styles.meta}>Holder: {payout.accountHolderName || "—"}</Text>
          <Text style={styles.meta}>Bank: {payout.bankName || "—"} · IFSC: {payout.ifscCode || "—"}</Text>
          <Text style={styles.meta}>A/C: {payout.accountNumber || "—"}</Text>
          {payout.upiId ? (
            <>
              <Text style={styles.meta}>UPI: {payout.upiId}</Text>
              <QrDisplay value={`upi://pay?pa=${payout.upiId}&pn=${encodeURIComponent(String(inspect?.name || "Org"))}`} size={140} />
            </>
          ) : null}
        </View>
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary },
});
