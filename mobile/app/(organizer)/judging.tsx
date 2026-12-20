import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Gavel, Share2 } from "lucide-react-native";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, EmptyState, Field, Input, PageHeader, SelectPicker, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openWhatsAppShare } from "@/lib/files";
import { useMyHackathons } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerJudgingScreen() {
  const toast = useToast();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const { data: events } = useMyHackathons(firebaseUser?.uid, isSuperAdmin);
  const [hackathonId, setHackathonId] = useState("");
  const activeId = hackathonId || events?.[0]?.id || "";
  const [tab, setTab] = useState<"judges" | "winners">("judges");
  const [judgeEmail, setJudgeEmail] = useState("");
  const [judgeName, setJudgeName] = useState("");

  async function addJudge() {
    if (!activeId || !judgeEmail.trim()) return toast.error("Enter judge email or username.");
    try {
      await api(`/api/organizer/hackathons/${activeId}/judges`, {
        method: "POST",
        body: { action: "add", email: judgeEmail.trim(), name: judgeName.trim() },
      });
      setJudgeEmail("");
      setJudgeName("");
      toast.success("Judge invited!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function notifyStart() {
    if (!activeId) return;
    try {
      await api(`/api/organizer/hackathons/${activeId}/judges`, {
        method: "POST",
        body: { action: "notify_start" },
      });
      toast.success("Judges notified!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Judging & Winners"
        actions={<Button variant="secondary" size="sm" onPress={notifyStart}>Notify Judges</Button>}
      />
      {(events ?? []).length > 0 ? (
        <SelectPicker
          value={activeId}
          onChange={setHackathonId}
          options={(events ?? []).map((e) => ({ label: e.name || e.id, value: e.id }))}
        />
      ) : (
        <EmptyState icon={<Gavel size={24} color={COLORS.brand} />} title="Create a hackathon first" />
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "judges", label: "Judges Panel" },
          { key: "winners", label: "Winners" },
        ]}
      />

      {tab === "judges" ? (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Add Judge</Text>
          <Field label="Email or @username" required><Input value={judgeEmail} onChangeText={setJudgeEmail} autoCapitalize="none" /></Field>
          <Field label="Display Name"><Input value={judgeName} onChangeText={setJudgeName} /></Field>
          <Button variant="primary" fullWidth onPress={addJudge}>Invite Judge</Button>
        </Card>
      ) : (
        <Card style={styles.card}>
          <Text style={styles.secTitle}>Announce Winners</Text>
          <Text style={styles.meta}>Share the official winner announcement directly to your WhatsApp group.</Text>
          <Button
            variant="aqua"
            fullWidth
            leftIcon={<Share2 size={15} color={COLORS.white} />}
            onPress={() => openWhatsAppShare(`🏆 Winners announced for ${events?.find((e) => e.id === activeId)?.name || "our hackathon"} on HACKSYRA!`)}
          >
            Share on WhatsApp
          </Button>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 12 },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
});
