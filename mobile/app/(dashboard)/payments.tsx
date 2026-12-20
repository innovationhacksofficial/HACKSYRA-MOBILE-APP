import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { CreditCard, Download } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { formatPaise } from "@/lib/format";
import { Button, Card, CardSkeleton, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { exportCsvFile } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function PaymentsScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { data: orders, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["my-orders", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.ORDERS), where("userId", "==", firebaseUser.uid))
      : null
  );

  async function handleExport() {
    await exportCsvFile(
      "hacksyra-payments.csv",
      ["Order ID", "Hackathon", "Amount (INR)", "Status", "Date"],
      (orders ?? []).map((o) => [
        o.orderNumber || o.id,
        o.hackathonName || "",
        Number(o.totalInPaise || 0) / 100,
        o.status || "",
        formatDate(o.createdAt as never),
      ])
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Payments & Receipts"
        actions={
          (orders ?? []).length > 0 ? (
            <Button variant="secondary" size="sm" leftIcon={<Download size={14} color={COLORS.brand} />} onPress={handleExport}>
              Export CSV
            </Button>
          ) : null
        }
      />
      {isLoading ? (
        <CardSkeleton />
      ) : (orders ?? []).length === 0 ? (
        <EmptyState icon={<CreditCard size={24} color={COLORS.brand} />} title="No payments yet" />
      ) : (
        (orders ?? []).map((o) => (
          <Card key={String(o.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{String(o.hackathonName || "Order")}</Text>
              <StatusBadge status={String(o.status || "paid")} />
            </View>
            <Text style={styles.mono}>{String(o.orderNumber || o.id)}</Text>
            <View style={styles.rowTop}>
              <Text style={styles.amount}>{formatPaise(Number(o.totalInPaise || o.amountInPaise || 0), "INR")}</Text>
              <Text style={styles.meta}>{formatDate(o.createdAt as never)}</Text>
            </View>
            <Button variant="secondary" size="sm" onPress={() => router.push(`/(dashboard)/payments-receipt/${o.id}` as never)}>
              View Receipt
            </Button>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  mono: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.brand },
  amount: { fontFamily: FONTS.stats, fontSize: 18, color: COLORS.heading },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.textMuted },
});
