import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { ClipboardCheck } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { Badge, Button, Card, CardSkeleton, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminReviewsScreen() {
  const router = useRouter();
  const { data: queue, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-reviews-all"],
    firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.HACKATHONS), where("status", "in", ["pending_review", "more_info_required"]))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Review Queue" subtitle="Inspect and approve organizer submissions." />
      {isLoading ? (
        <CardSkeleton />
      ) : (queue ?? []).length === 0 ? (
        <EmptyState icon={<ClipboardCheck size={24} color={COLORS.emerald} />} title="Review queue is empty!" />
      ) : (
        (queue ?? []).map((h) => (
          <Card key={String(h.id)} style={styles.card} onPress={() => router.push(`/(admin)/reviews/${h.id}` as never)}>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <StatusBadge status={String(h.status || "pending_review")} />
              <Badge tone={h.listingFeePaid ? "green" : "amber"}>{h.listingFeePaid ? "Fee Paid" : "Unpaid/Free"}</Badge>
            </View>
            <Text style={styles.title}>{String(h.name || "Untitled Hackathon")}</Text>
            <Text style={styles.meta}>{String(h.organizerName || h.contactEmail || "")}</Text>
            <Button variant="primary" size="sm" onPress={() => router.push(`/(admin)/reviews/${h.id}` as never)}>Inspect &amp; Decide</Button>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 8 },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary },
});
