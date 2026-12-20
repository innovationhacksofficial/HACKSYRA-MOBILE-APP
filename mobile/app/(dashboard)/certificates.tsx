import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { Award, Download } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { Badge, Button, Card, CardSkeleton, CopyButton, EmptyState, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { downloadAndSharePdf } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS } from "@/theme/tokens";

export default function CertificatesScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { data: certs, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["my-certs-list", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.CERTIFICATES), where("userId", "==", firebaseUser.uid))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader title="My Certificates" />
      {isLoading ? (
        <CardSkeleton />
      ) : (certs ?? []).length === 0 ? (
        <EmptyState icon={<Award size={26} color={COLORS.brand} />} title="No certificates yet" description="Participate in hackathons to earn verified PDF credentials." />
      ) : (
        (certs ?? []).map((c) => {
          const serial = String(c.serial || c.id);
          const revoked = Boolean(c.revoked);
          return (
            <Card key={serial} style={[styles.card, { borderColor: COLORS.brand200 }]}>
              <View style={styles.rowTop}>
                <View style={styles.iconTile}><Award size={20} color={COLORS.brand} /></View>
                <Badge tone={revoked ? "red" : "green"}>{revoked ? "Revoked" : "Verified"}</Badge>
              </View>
              <Text style={styles.type}>{String(c.type || "Participation").toUpperCase()}</Text>
              <Text style={styles.title}>{String(c.hackathonName || "HACKSYRA Event")}</Text>
              <Text style={styles.meta}>Issued {formatDate(c.issuedAt as never)}</Text>
              <View style={styles.serialRow}>
                <Text style={styles.serial} numberOfLines={1}>{serial}</Text>
                <CopyButton text={serial} />
              </View>
              {!revoked ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    variant="primary"
                    size="sm"
                    style={{ flex: 1 }}
                    fullWidth
                    leftIcon={<Download size={14} color={COLORS.white} />}
                    onPress={() => downloadAndSharePdf(`/api/certificates/${encodeURIComponent(serial)}/pdf`, `certificate-${serial}.pdf`)}
                  >
                    PDF
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    style={{ flex: 1 }}
                    fullWidth
                    onPress={() => router.push(`/(public)/verify/${serial}` as never)}
                  >
                    Verify
                  </Button>
                </View>
              ) : null}
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.brand50, alignItems: "center", justifyContent: "center" },
  type: { fontFamily: FONTS.bodyBold, fontSize: 10.5, letterSpacing: 0.7, color: COLORS.brand },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.textSecondary },
  serialRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, backgroundColor: COLORS.bgApp, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  serial: { flex: 1, fontFamily: FONTS.monoBold, fontSize: 12, color: COLORS.heading },
});
