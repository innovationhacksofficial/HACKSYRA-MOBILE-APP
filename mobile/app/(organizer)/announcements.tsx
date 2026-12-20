import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { Megaphone, Share2 } from "lucide-react-native";
import { COLLECTIONS, SUB } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Markdown } from "@/components/Markdown";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, SelectPicker, SwitchRow, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openWhatsAppShare } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useMyHackathons } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerAnnouncementsScreen() {
  const toast = useToast();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const { data: events } = useMyHackathons(firebaseUser?.uid, isSuperAdmin);

  const [hackathonId, setHackathonId] = useState("");
  const activeId = hackathonId || events?.[0]?.id || "";
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const { data: feed } = useLiveQuery<Record<string, unknown>>(
    ["org-ann", activeId || null],
    activeId && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.HACKATHONS, activeId, SUB.ANNOUNCEMENTS), orderBy("createdAt", "desc"), limit(30))
      : null
  );

  async function publish() {
    if (!activeId || !title.trim() || !body.trim()) return toast.error("Headline and message are required.");
    setPublishing(true);
    try {
      await api(`/api/organizer/hackathons/${activeId}/announcements`, {
        method: "POST",
        body: { title: title.trim(), body: body.trim(), pinned, sendEmail },
      });
      setTitle("");
      setBody("");
      toast.success("Announcement published!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader title="Announcements" />
      {(events ?? []).length > 0 ? (
        <SelectPicker
          value={activeId}
          onChange={setHackathonId}
          options={(events ?? []).map((e) => ({ label: e.name || e.id, value: e.id }))}
        />
      ) : null}

      <Card style={styles.card}>
        <Field label="Headline" required><Input value={title} onChangeText={setTitle} /></Field>
        <Field label="Message (Markdown)" required><Textarea value={body} onChangeText={setBody} rows={4} /></Field>
        <SwitchRow label="Pin to top" value={pinned} onValueChange={setPinned} />
        <SwitchRow label="Email all confirmed participants" value={sendEmail} onValueChange={setSendEmail} />
        <Button variant="primary" fullWidth loading={publishing} onPress={publish}>Publish Announcement</Button>
      </Card>

      {(feed ?? []).length === 0 ? (
        <EmptyState icon={<Megaphone size={22} color={COLORS.brand} />} title="No announcements yet" />
      ) : (
        (feed ?? []).map((a) => (
          <Card key={String(a.id)} style={styles.card}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Text style={styles.title}>{String(a.title || "")}</Text>
              {a.pinned ? <Badge tone="blue">Pinned</Badge> : null}
              {a.sendEmail ? <Badge tone="green">Emailed</Badge> : null}
            </View>
            <Markdown content={String(a.body || "")} compact />
            <Button
              variant="aqua"
              size="sm"
              leftIcon={<Share2 size={13} color={COLORS.white} />}
              onPress={() => openWhatsAppShare(`${a.title}\n\n${a.body}`)}
            >
              Share on WhatsApp
            </Button>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  title: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
});
