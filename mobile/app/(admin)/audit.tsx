import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { Button, Card, CardSkeleton, PageHeader, SelectPicker } from "@/components/ui";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminAuditScreen() {
  const [resource, setResource] = useState("all");
  const [maxRows, setMaxRows] = useState(50);

  const { data: logs, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-audit-log", resource, maxRows],
    firebaseReady()
      ? () =>
          resource === "all"
            ? query(collection(clientDb(), COLLECTIONS.AUDIT_LOGS), orderBy("createdAt", "desc"), limit(maxRows))
            : query(collection(clientDb(), COLLECTIONS.AUDIT_LOGS), where("resource", "==", resource), limit(maxRows))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Audit Log" />
      <SelectPicker
        value={resource}
        onChange={setResource}
        options={[
          { label: "All Resources", value: "all" },
          { label: "Hackathons", value: "hackathons" },
          { label: "Orders", value: "orders" },
          { label: "Users", value: "users" },
          { label: "Organizations", value: "organizations" },
          { label: "Platform Settings", value: "platformSettings" },
        ]}
      />
      {isLoading ? (
        <CardSkeleton />
      ) : (
        <>
          {(logs ?? []).map((a) => (
            <Card key={String(a.id)} style={styles.card}>
              <View style={styles.rowTop}>
                <Text style={styles.mono}>{String(a.action || "event")}</Text>
                <Text style={styles.meta}>{formatDate(a.createdAt as never)}</Text>
              </View>
              <Text style={styles.meta}>Actor: {String(a.actorEmail || a.actorId || "—")}</Text>
              {a.targetId ? <Text style={styles.meta}>Target: {String(a.targetId)}</Text> : null}
            </Card>
          ))}
          {(logs ?? []).length >= maxRows ? (
            <Button variant="secondary" fullWidth onPress={() => setMaxRows((n) => n + 50)}>Load More</Button>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 4 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  mono: { fontFamily: FONTS.monoBold, fontSize: 12, color: COLORS.brand, flex: 1 },
  meta: { fontFamily: FONTS.body, fontSize: 11.5, color: COLORS.textSecondary },
});
