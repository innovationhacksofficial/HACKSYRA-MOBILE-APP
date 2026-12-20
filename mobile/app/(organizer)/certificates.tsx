import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, limit, query, where } from "firebase/firestore";
import { Award, Download } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, EmptyState, Field, PageHeader, SelectPicker } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { downloadAndSharePdf } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useMyHackathons } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerCertificatesScreen() {
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const { data: events } = useMyHackathons(firebaseUser?.uid, isSuperAdmin);

  const [hackathonId, setHackathonId] = useState("");
  const activeId = hackathonId || events?.[0]?.id || "";
  const [audience, setAudience] = useState("all_confirmed");
  const [certType, setCertType] = useState("participation");
  const [issuing, setIssuing] = useState(false);

  const { data: certs } = useLiveQuery<Record<string, unknown>>(
    ["org-certs", activeId || null],
    activeId && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.CERTIFICATES), where("hackathonId", "==", activeId), limit(100))
      : null
  );

  async function issue() {
    if (!activeId) return;
    setIssuing(true);
    try {
      await api(`/api/organizer/hackathons/${activeId}/certificates`, {
        method: "POST",
        body: { audience, type: certType },
      });
      toast.success("Certificates issued!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setIssuing(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Certificates Issuer" />
      <Card style={styles.card}>
        <Field label="Hackathon">
          <SelectPicker value={activeId} onChange={setHackathonId} options={(events ?? []).map((e) => ({ label: e.name || e.id, value: e.id }))} />
        </Field>
        <Field label="Audience">
          <SelectPicker
            value={audience}
            onChange={setAudience}
            options={[
              { label: "All Confirmed", value: "all_confirmed" },
              { label: "Checked In", value: "checked_in" },
              { label: "Submitted", value: "submitted" },
              { label: "Winners", value: "winners" },
            ]}
          />
        </Field>
        <Field label="Type">
          <SelectPicker
            value={certType}
            onChange={setCertType}
            options={[
              { label: "Participation", value: "participation" },
              { label: "Finalist", value: "finalist" },
              { label: "Winner", value: "winner" },
              { label: "Runner Up", value: "runner_up" },
              { label: "Judge", value: "judge" },
            ]}
          />
        </Field>
        <Button variant="primary" fullWidth loading={issuing} onPress={issue}>Issue Certificates</Button>
      </Card>

      {(certs ?? []).length === 0 ? (
        <EmptyState icon={<Award size={22} color={COLORS.brand} />} title="No issued certificates yet" />
      ) : (
        (certs ?? []).map((c) => {
          const serial = String(c.serial || c.id);
          return (
            <Card key={serial} style={styles.card}>
              <View style={styles.rowTop}>
                <Text style={styles.title}>{String(c.recipientName || "Recipient")}</Text>
                <Badge tone="blue">{String(c.type || "participation")}</Badge>
              </View>
              <Text style={styles.mono}>{serial}</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="secondary" size="sm" onPress={() => router.push(`/(public)/verify/${serial}` as never)}>Verify</Button>
                <Button variant="primary" size="sm" leftIcon={<Download size={13} color={COLORS.white} />} onPress={() => downloadAndSharePdf(`/api/certificates/${encodeURIComponent(serial)}/pdf`, `cert-${serial}.pdf`)}>PDF</Button>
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
  title: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  mono: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.brand },
});
