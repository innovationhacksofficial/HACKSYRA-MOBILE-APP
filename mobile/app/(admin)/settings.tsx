import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, Field, Input, PageHeader, SwitchRow } from "@/components/ui";
import { api } from "@/lib/api";
import { usePlatformSettings } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import { COLORS } from "@/theme/tokens";

export default function AdminSettingsScreen() {
  const toast = useToast();
  const { data: settings } = usePlatformSettings();

  const [feeInr, setFeeInr] = useState("0");
  const [supportEmail, setSupportEmail] = useState("support@innovationhacks.in");
  const [publicVoting, setPublicVoting] = useState(true);
  const [mentorSessions, setMentorSessions] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setFeeInr(String((settings.listingFeeInPaise ?? 0) / 100));
    if (settings.supportEmail) setSupportEmail(settings.supportEmail);
    const flags = (settings as unknown as { featureFlags?: { publicVoting?: boolean; mentorSessions?: boolean } }).featureFlags;
    if (flags) {
      if (flags.publicVoting !== undefined) setPublicVoting(Boolean(flags.publicVoting));
      if (flags.mentorSessions !== undefined) setMentorSessions(Boolean(flags.mentorSessions));
    }
  }, [settings]);

  async function save() {
    setSaving(true);
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: {
          listingFeeInPaise: Math.max(0, Math.round(Number(feeInr || 0) * 100)),
          supportEmail: supportEmail.trim(),
          featureFlags: { publicVoting, mentorSessions },
        },
      });
      toast.success("Platform settings saved!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Platform Settings" />
      <Card style={styles.card}>
        <Field label="Listing Fee (INR)"><Input value={feeInr} onChangeText={setFeeInr} keyboardType="number-pad" /></Field>
        <Field label="Support Email"><Input value={supportEmail} onChangeText={setSupportEmail} keyboardType="email-address" autoCapitalize="none" /></Field>
        <SwitchRow label="Public Voting" value={publicVoting} onValueChange={setPublicVoting} />
        <SwitchRow label="Mentor Sessions" value={mentorSessions} onValueChange={setMentorSessions} />
        <Button variant="primary" fullWidth loading={saving} onPress={save}>Save Platform Settings</Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 12 },
});
