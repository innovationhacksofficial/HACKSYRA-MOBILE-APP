import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Download, Send } from "lucide-react-native";
import { Badge, Button, Card, CardSkeleton, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { exportCsvFile } from "@/lib/files";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerSubmissionsScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ["org-submissions-api"],
    queryFn: () => api<{ submissions?: Record<string, unknown>[] }>("/api/organizer/submissions"),
  });
  const list = data?.submissions ?? [];
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Submissions"
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download size={14} color={COLORS.brand} />}
            onPress={() =>
              exportCsvFile(
                "submissions.csv",
                ["Title", "Team", "Hackathon", "Score", "Status"],
                list.map((s) => [s.projectTitle || s.title || "", s.teamName || "", s.hackathonName || "", s.averageScore ?? "", s.status || ""])
              )
            }
          >
            CSV ({list.length})
          </Button>
        }
      />
      {isLoading ? (
        <CardSkeleton />
      ) : list.length === 0 ? (
        <EmptyState icon={<Send size={24} color={COLORS.brand} />} title="No submissions yet" />
      ) : (
        list.map((s) => {
          const id = String(s.id);
          const expanded = selected === id;
          return (
            <Card key={id} style={styles.card} onPress={() => setSelected(expanded ? null : id)}>
              <View style={styles.rowTop}>
                <Text style={styles.title}>{String(s.projectTitle || s.title || "Project")}</Text>
                <StatusBadge status={String(s.status || "submitted")} />
              </View>
              <Text style={styles.meta}>{String(s.teamName || "Solo")} · {String(s.hackathonName || "")}</Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {s.rank ? <Badge tone="amber">#{String(s.rank)}</Badge> : null}
                {s.averageScore !== undefined ? <Badge tone="blue">Score: {Number(s.averageScore).toFixed(1)}</Badge> : null}
              </View>
              {expanded && s.tagline ? <Text style={styles.meta}>{String(s.tagline)}</Text> : null}
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 6 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary },
});
