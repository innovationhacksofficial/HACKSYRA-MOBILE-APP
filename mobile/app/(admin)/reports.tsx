import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, orderBy, query } from "firebase/firestore";
import { Flag } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, CardSkeleton, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminReportsScreen() {
  const toast = useToast();
  const { data: reports, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-reports"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.MODERATION_REPORTS), orderBy("createdAt", "desc")) : null
  );

  async function decide(id: string, status: "resolved" | "dismissed") {
    try {
      await api(`/api/admin/reports/${id}`, { method: "POST", body: { status } });
      toast.success(`Report ${status}`);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Moderation Reports" />
      {isLoading ? (
        <CardSkeleton />
      ) : (reports ?? []).length === 0 ? (
        <EmptyState icon={<Flag size={24} color={COLORS.emerald} />} title="No open reports" />
      ) : (
        (reports ?? []).map((r) => (
          <Card key={String(r.id)} style={styles.card}>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <StatusBadge status={String(r.status || "open")} />
              <Badge tone="gray">{String(r.targetType || "ITEM").toUpperCase()}</Badge>
            </View>
            <Text style={styles.title}>{String(r.reason || "Report")}</Text>
            {r.details ? <Text style={styles.meta}>{String(r.details)}</Text> : null}
            {r.status === "open" ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="primary" size="sm" onPress={() => decide(String(r.id), "resolved")}>Resolve</Button>
                <Button variant="secondary" size="sm" onPress={() => decide(String(r.id), "dismissed")}>Dismiss</Button>
              </View>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 8 },
  title: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary },
});
