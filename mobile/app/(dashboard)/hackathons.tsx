import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { Trophy } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, CardSkeleton, ConfirmDialog, EmptyState, PageHeader, StatusBadge, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function MyHackathonsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const [tab, setTab] = useState<"active" | "cancelled" | "all">("active");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { data: regs, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["my-regs-page", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", firebaseUser.uid))
      : null
  );

  const filtered = useMemo(() => {
    const all = regs ?? [];
    if (tab === "active") return all.filter((r) => r.status !== "cancelled" && r.status !== "rejected");
    if (tab === "cancelled") return all.filter((r) => r.status === "cancelled" || r.status === "rejected");
    return all;
  }, [regs, tab]);

  async function confirmCancel() {
    if (!cancelId) return;
    setCancelling(true);
    try {
      await api(`/api/registrations/${cancelId}/cancel`, { method: "POST" });
      toast.success("Registration cancelled.");
      setCancelId(null);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="My Hackathons"
        actions={<Button variant="primary" size="sm" onPress={() => router.push("/(public)/hackathons" as never)}>Browse</Button>}
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "active", label: "Active" },
          { key: "cancelled", label: "Cancelled" },
          { key: "all", label: "All", badge: (regs ?? []).length },
        ]}
      />
      {isLoading ? (
        <CardSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Trophy size={24} color={COLORS.brand} />} title="No registrations here yet" />
      ) : (
        filtered.map((r) => (
          <Card key={String(r.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title} numberOfLines={2}>{String(r.hackathonName || "Hackathon")}</Text>
              <StatusBadge status={String(r.status || "confirmed")} />
            </View>
            <Text style={styles.meta}>Registered {formatDate(r.createdAt as never)}</Text>
            <View style={styles.actions}>
              <Button variant="secondary" size="sm" onPress={() => router.push("/(dashboard)/tickets" as never)}>Pass &amp; QR</Button>
              <Button variant="secondary" size="sm" onPress={() => router.push("/(dashboard)/teams" as never)}>Team</Button>
              <Button variant="primary" size="sm" onPress={() => router.push("/(dashboard)/submissions" as never)}>Submit</Button>
              {r.status !== "cancelled" ? (
                <Button variant="danger" size="sm" onPress={() => setCancelId(String(r.id))}>Cancel</Button>
              ) : null}
            </View>
          </Card>
        ))
      )}

      <ConfirmDialog
        open={Boolean(cancelId)}
        onClose={() => setCancelId(null)}
        onConfirm={confirmCancel}
        loading={cancelling}
        danger
        title="Cancel Registration?"
        description="This will release your spot for this hackathon."
        confirmLabel="Cancel Spot"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.textSecondary },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
});
