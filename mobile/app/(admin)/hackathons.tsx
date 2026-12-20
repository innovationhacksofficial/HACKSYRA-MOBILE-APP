import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { Search, Star } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, CardSkeleton, Input, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminHackathonsScreen() {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const { data: rows, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-all-hackathons"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.HACKATHONS), orderBy("updatedAt", "desc"), limit(100)) : null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter((h) => h.name && (!q || `${h.name} ${h.organizerName || ""}`.toLowerCase().includes(q)));
  }, [rows, search]);

  async function toggleFeature(id: string, current: boolean) {
    try {
      await api(`/api/admin/hackathons/${id}/feature`, { method: "POST", body: { featured: !current } });
      toast.success(!current ? "Marked Featured!" : "Removed from Featured");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function toggleSuspend(id: string, isSuspended: boolean) {
    try {
      await api(`/api/admin/hackathons/${id}/${isSuspended ? "unsuspend" : "suspend"}`, {
        method: "POST",
        body: { reason: "Admin moderation action" },
      });
      toast.success(isSuspended ? "Restored" : "Suspended");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="All Hackathons" />
      <Input value={search} onChangeText={setSearch} placeholder="Search events..." leftIcon={<Search size={16} color={COLORS.brand} />} />
      {isLoading ? (
        <CardSkeleton />
      ) : (
        filtered.map((h) => {
          const id = String(h.id);
          const featured = Boolean(h.isFeatured);
          const suspended = h.status === "suspended";
          return (
            <Card key={id} style={styles.card}>
              <View style={styles.rowTop}>
                <Text style={styles.title} numberOfLines={1}>{String(h.name)}</Text>
                <StatusBadge status={String(h.status || "draft")} />
              </View>
              <Text style={styles.meta}>{String(h.organizerName || "")} · {Number(h.registrationCount || 0)} regs</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Button variant="secondary" size="sm" onPress={() => router.push(`/(admin)/reviews/${id}` as never)}>Inspect</Button>
                <Button
                  variant={featured ? "primary" : "secondary"}
                  size="sm"
                  leftIcon={<Star size={13} color={featured ? COLORS.white : COLORS.amber} />}
                  onPress={() => toggleFeature(id, featured)}
                >
                  {featured ? "Featured" : "Feature"}
                </Button>
                <Button variant={suspended ? "secondary" : "danger"} size="sm" onPress={() => toggleSuspend(id, suspended)}>
                  {suspended ? "Restore" : "Suspend"}
                </Button>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
});
