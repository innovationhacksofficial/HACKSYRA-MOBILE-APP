import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Markdown } from "@/components/Markdown";
import { Button, Card, CardSkeleton, ConfirmDialog, EmptyState, Field, Input, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useHackathon } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminReviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { data: h, isLoading } = useHackathon(id);

  const [dialog, setDialog] = useState<null | "approve" | "reject" | "info">(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) return <View style={styles.pad}><CardSkeleton /></View>;
  if (!h) return <View style={styles.pad}><EmptyState title="Hackathon not found" /></View>;

  async function decide(action: "approve" | "reject" | "request-info") {
    setBusy(true);
    try {
      await api(`/api/admin/hackathons/${h!.id}/${action}`, {
        method: "POST",
        body: { reason: note.trim(), message: note.trim() },
      });
      toast.success(`Action completed: ${action}`);
      setDialog(null);
      setNote("");
      router.back();
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
      <Button variant="ghost" size="sm" onPress={() => router.back()}>← Review Queue</Button>
      <StatusBadge status={h.status} />
      <Text style={styles.title}>{h.name}</Text>
      {h.coverImage ? <Image source={{ uri: h.coverImage }} style={styles.cover} contentFit="cover" /> : null}
      <Card style={styles.card}>
        <Text style={styles.secTitle}>Summary &amp; Description</Text>
        <Markdown content={h.description || h.summary || "No description provided."} />
      </Card>
      <Card style={styles.card}>
        <Text style={styles.secTitle}>Rules</Text>
        <Markdown content={h.rules || "No rules provided."} />
      </Card>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button variant="secondary" style={{ flex: 1 }} fullWidth onPress={() => setDialog("info")}>Ask Info</Button>
        <Button variant="danger" style={{ flex: 1 }} fullWidth onPress={() => setDialog("reject")}>Reject</Button>
        <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => setDialog("approve")}>Approve</Button>
      </View>

      <ConfirmDialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        onConfirm={() => decide(dialog === "info" ? "request-info" : dialog!)}
        loading={busy}
        danger={dialog === "reject"}
        title={dialog === "approve" ? "Approve & Go Live?" : dialog === "reject" ? "Reject Hackathon?" : "Request More Info"}
        confirmLabel={dialog === "approve" ? "Approve" : dialog === "reject" ? "Reject" : "Send Request"}
      >
        {dialog !== "approve" ? (
          <Field label="Reason / Message" required>
            <Input value={note} onChangeText={setNote} placeholder="Explain what needs attention..." />
          </Field>
        ) : null}
      </ConfirmDialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  title: { fontFamily: FONTS.displayExtra, fontSize: 22, color: COLORS.heading },
  cover: { width: "100%", aspectRatio: 16 / 9, borderRadius: 20, backgroundColor: COLORS.brand50 },
  card: { padding: 16, gap: 8 },
  secTitle: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
});
