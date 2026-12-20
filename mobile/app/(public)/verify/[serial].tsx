import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc } from "firebase/firestore";
import { Award, ShieldCheck } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { Badge, Button, Card, CardSkeleton, EmptyState } from "@/components/ui";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveDoc } from "@/lib/live";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function VerifyCertificateScreen() {
  const { serial } = useLocalSearchParams<{ serial: string }>();
  const router = useRouter();
  const { data: cert, isLoading } = useLiveDoc<Record<string, unknown>>(
    ["verify-cert", serial],
    serial && firebaseReady() ? () => doc(clientDb(), COLLECTIONS.CERTIFICATES, serial) : null
  );

  if (isLoading) return <View style={styles.pad}><CardSkeleton label="Verifying serial..." /></View>;
  if (!cert) {
    return (
      <View style={styles.pad}>
        <EmptyState
          icon={<Award size={26} color={COLORS.brand} />}
          title="Certificate not found"
          description={`No certificate matches serial "${serial}".`}
          action={<Button variant="primary" size="sm" onPress={() => router.replace("/(public)" as never)}>Go Home</Button>}
        />
      </View>
    );
  }

  const revoked = Boolean(cert.revoked);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      <Card style={[styles.card, { borderColor: COLORS.brand200 }]}>
        <Badge tone={revoked ? "red" : "green"}>{revoked ? "Revoked Certificate" : "Permanent Verified Certificate"}</Badge>
        <Text style={styles.serial}>{String(serial)}</Text>

        <View style={styles.awardTile}>
          <Award size={36} color={COLORS.brand} />
        </View>
        <Text style={styles.recipient}>{String(cert.recipientName || cert.userName || "Builder")}</Text>
        <Text style={styles.event}>{String(cert.hackathonName || "HACKSYRA Event")}</Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaBox}>
            <Text style={styles.metaLbl}>CREDENTIAL</Text>
            <Text style={styles.metaVal}>{String(cert.type || "Participation")}</Text>
          </View>
          <View style={styles.metaBox}>
            <Text style={styles.metaLbl}>ORGANIZED BY</Text>
            <Text style={styles.metaVal}>{String(cert.organizerName || "Innovation Hacks")}</Text>
          </View>
          <View style={styles.metaBox}>
            <Text style={styles.metaLbl}>ISSUED</Text>
            <Text style={styles.metaVal}>{formatDate(cert.issuedAt as never) || "Verified"}</Text>
          </View>
        </View>

        <LinearGradient colors={["#EEF4FF", "#E0F2FE"]} style={styles.seal}>
          <ShieldCheck size={20} color={COLORS.brand} />
          <Text style={styles.sealText}>Cryptographically issued on HACKSYRA · innovationhacks.in</Text>
        </LinearGradient>

        <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
          <Button variant="secondary" style={{ flex: 1 }} fullWidth onPress={() => router.push("/(public)/hackathons" as never)}>
            Explore
          </Button>
          <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => router.replace("/(public)" as never)}>
            Home
          </Button>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  card: { padding: 24, alignItems: "center", gap: 12 },
  serial: { fontFamily: FONTS.monoBold, fontSize: 13, color: COLORS.brand },
  awardTile: { width: 68, height: 68, borderRadius: 22, backgroundColor: COLORS.brand50, alignItems: "center", justifyContent: "center", marginTop: 4 },
  recipient: { fontFamily: FONTS.displayExtra, fontSize: 23, color: COLORS.heading, textAlign: "center" },
  event: { fontFamily: FONTS.bodySemi, fontSize: 15, color: COLORS.textSecondary, textAlign: "center" },
  metaGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metaBox: { flex: 1, minWidth: "30%", backgroundColor: COLORS.bgApp, padding: 10, borderRadius: RADIUS.md, alignItems: "center", gap: 2, borderWidth: 1, borderColor: COLORS.border },
  metaLbl: { fontFamily: FONTS.bodyBold, fontSize: 9, color: COLORS.textMuted, letterSpacing: 0.6 },
  metaVal: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.heading, textAlign: "center" },
  seal: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: RADIUS.lg, width: "100%" },
  sealText: { flex: 1, fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.brand },
});
