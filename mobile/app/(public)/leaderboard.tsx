import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react-native";
import { Avatar, Badge, Card, CardSkeleton, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

interface LeaderRow {
  uid?: string;
  username?: string;
  displayName?: string;
  photoURL?: string;
  hackathonsCount?: number;
  projectsCount?: number;
  winsCount?: number;
  points?: number;
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => api<{ builders?: LeaderRow[]; leaders?: LeaderRow[]; recentWinners?: Record<string, unknown>[] }>("/api/leaderboard"),
    refetchInterval: 60_000,
  });

  const rows = useMemo(() => data?.builders ?? data?.leaders ?? [], [data]);
  const winners = data?.recentWinners ?? [];

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="Leaderboard"
        subtitle="Top builders ranked by hackathons, shipped projects, and wins."
        badge={<Badge tone="green" dot>Live · {rows.length}</Badge>}
      />

      <View style={styles.formulaGrid}>
        {[
          { lbl: "Win", pts: "+100", bg: COLORS.amberBg, color: COLORS.amberText },
          { lbl: "Project", pts: "+30", bg: COLORS.brand50, color: COLORS.brand },
          { lbl: "Event", pts: "+15", bg: COLORS.emeraldBg, color: COLORS.emeraldText },
          { lbl: "Judge", pts: "+20", bg: COLORS.indigoBg, color: COLORS.indigo },
        ].map((f) => (
          <View key={f.lbl} style={[styles.formulaPill, { backgroundColor: f.bg }]}>
            <Text style={[styles.formulaPts, { color: f.color }]}>{f.pts}</Text>
            <Text style={[styles.formulaLbl, { color: f.color }]}>{f.lbl}</Text>
          </View>
        ))}
      </View>

      {isLoading ? (
        <CardSkeleton label="Loading rankings..." />
      ) : rows.length === 0 ? (
        <EmptyState icon={<Trophy size={24} color={COLORS.amber} />} title="Leaderboard updating soon" />
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map((r, idx) => (
            <Card
              key={r.uid || r.username || String(idx)}
              style={styles.rowCard}
              onPress={r.username ? () => router.push(`/(public)/u/${r.username}` as never) : undefined}
            >
              <Text
                style={[
                  styles.rankNum,
                  idx === 0 && { color: COLORS.amber },
                  idx === 1 && { color: COLORS.brand },
                  idx === 2 && { color: "#EA580C" },
                ]}
              >
                #{idx + 1}
              </Text>
              <Avatar name={r.displayName || r.username || "B"} src={r.photoURL} size="md" />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.name} numberOfLines={1}>{r.displayName || r.username || "Builder"}</Text>
                <Text style={styles.meta}>
                  {r.hackathonsCount ?? 0} events · {r.projectsCount ?? 0} projects · {r.winsCount ?? 0} wins
                </Text>
              </View>
              <Badge tone="blue">{r.points ?? 0} pts</Badge>
            </Card>
          ))}
        </View>
      )}

      {winners.length > 0 ? (
        <View style={{ gap: 10, marginTop: 8 }}>
          <Text style={styles.secTitle}>Recent Winners</Text>
          {winners.slice(0, 6).map((w, i) => (
            <Pressable key={String(w.id || i)}>
              <Card style={[styles.winCard, { borderColor: COLORS.amberBorder, backgroundColor: COLORS.amberBg }]}>
                <Badge tone="amber">Winner</Badge>
                <Text style={styles.name}>{String(w.projectTitle || w.teamName || "Winning Build")}</Text>
                <Text style={styles.meta}>{String(w.hackathonName || "")}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  formulaGrid: { flexDirection: "row", gap: 8 },
  formulaPill: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: RADIUS.lg },
  formulaPts: { fontFamily: FONTS.stats, fontSize: 15 },
  formulaLbl: { fontFamily: FONTS.bodyBold, fontSize: 10.5 },
  rowCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },
  rankNum: { fontFamily: FONTS.stats, fontSize: 16, color: COLORS.textSecondary, width: 32 },
  name: { fontFamily: FONTS.display, fontSize: 14.5, color: COLORS.heading },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 11.5, color: COLORS.textSecondary },
  secTitle: { fontFamily: FONTS.display, fontSize: 17, color: COLORS.heading },
  winCard: { padding: 14, gap: 6 },
});
