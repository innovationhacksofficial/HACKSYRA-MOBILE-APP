import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Plus, Trophy } from "lucide-react-native";
import { isLive } from "@shared/lib/domain/status";
import { Button, Card, CardSkeleton, EmptyState, PageHeader, StatusBadge, Tabs } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useMyHackathons } from "@/lib/hooks";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerEventsScreen() {
  const router = useRouter();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const { data: events, isLoading } = useMyHackathons(firebaseUser?.uid, isSuperAdmin);
  const [tab, setTab] = useState<"all" | "live" | "review" | "drafts">("all");

  const filtered = useMemo(() => {
    const all = events ?? [];
    if (tab === "live") return all.filter((e) => isLive(e.status));
    if (tab === "review") return all.filter((e) => e.status === "pending_review");
    if (tab === "drafts") return all.filter((e) => !isLive(e.status) && e.status !== "pending_review");
    return all;
  }, [events, tab]);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="My Hackathons"
        actions={
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} color={COLORS.white} />} onPress={() => router.push("/(organizer)/create" as never)}>
            Create
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "all", label: "All", badge: (events ?? []).length },
          { key: "live", label: "Live" },
          { key: "review", label: "In Review" },
          { key: "drafts", label: "Drafts" },
        ]}
      />
      {isLoading ? (
        <CardSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Trophy size={24} color={COLORS.brand} />} title="No events in this tab" />
      ) : (
        filtered.map((h) => (
          <Card key={h.id} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{h.name || "Untitled Draft"}</Text>
              <StatusBadge status={h.status} />
            </View>
            {h.tagline ? <Text style={styles.desc} numberOfLines={2}>{h.tagline}</Text> : null}
            <Text style={styles.meta}>
              {h.registrationCount ?? 0} registered · {h.submissionCount ?? 0} submissions
            </Text>
            <View style={styles.actions}>
              <Button variant="secondary" size="sm" onPress={() => router.push({ pathname: "/(organizer)/create", params: { id: h.id } } as never)}>
                {isLive(h.status) ? "Edit Event" : "Resume Setup"}
              </Button>
              {isLive(h.status) ? (
                <>
                  <Button variant="secondary" size="sm" onPress={() => router.push("/(organizer)/participants" as never)}>People</Button>
                  <Button variant="primary" size="sm" onPress={() => router.push("/(organizer)/judging" as never)}>Winners</Button>
                </>
              ) : null}
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 8 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  meta: { fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.textMuted },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
});
