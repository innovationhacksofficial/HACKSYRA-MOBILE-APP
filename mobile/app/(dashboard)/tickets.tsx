import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, query, where } from "firebase/firestore";
import { Ticket } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { QrDisplay } from "@/components/QrDisplay";
import { Card, CardSkeleton, CopyButton, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function TicketsScreen() {
  const { firebaseUser } = useAuth();
  const { data: tickets, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["my-tickets", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.TICKETS), where("userId", "==", firebaseUser.uid))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader title="My Tickets & QR Passes" subtitle="Show these QR codes at venue check-in." />
      {isLoading ? (
        <CardSkeleton label="Loading tickets..." />
      ) : (tickets ?? []).length === 0 ? (
        <EmptyState icon={<Ticket size={24} color={COLORS.brand} />} title="No tickets yet" description="Register for a hackathon to receive your QR pass." />
      ) : (
        (tickets ?? []).map((t) => {
          const code = String(t.qrPayload || t.ticketNumber || t.id);
          return (
            <Card key={String(t.id)} strong style={styles.ticketCard}>
              <QrDisplay value={code} size={150} />
              <StatusBadge status={String(t.status || "confirmed")} />
              <Text style={styles.event}>{String(t.hackathonName || "Hackathon Pass")}</Text>
              <Text style={styles.number}>{String(t.ticketNumber || t.id)}</Text>
              <Text style={styles.meta}>
                {[t.attendeeName, t.tierName].filter(Boolean).join(" · ")}
              </Text>
              <CopyButton text={String(t.ticketNumber || t.id)} label="Copy Ticket ID" />
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  ticketCard: { padding: 20, alignItems: "center", gap: 10 },
  event: { fontFamily: FONTS.display, fontSize: 17, color: COLORS.heading, textAlign: "center" },
  number: { fontFamily: FONTS.monoBold, fontSize: 14, color: COLORS.brand },
  meta: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.textSecondary },
});
