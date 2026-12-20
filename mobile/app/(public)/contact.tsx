import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { CheckCircle2, Mail } from "lucide-react-native";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, Field, Input, SelectPicker, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openExternalUrl } from "@/lib/files";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function ContactScreen() {
  const toast = useToast();
  const { user, firebaseUser } = useAuth();
  const [name, setName] = useState(user?.displayName || firebaseUser?.displayName || "");
  const [email, setEmail] = useState(firebaseUser?.email || "");
  const [topic, setTopic] = useState("support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !email.trim() || !message.trim()) {
      return toast.error("Please fill in name, email, and message.");
    }
    setSending(true);
    try {
      const res = await api<{ id?: string }>("/api/contact", {
        method: "POST",
        body: { name: name.trim(), email: email.trim(), topic, subject: subject.trim(), message: message.trim() },
      });
      setSentId(res.id || "OK");
      toast.success("Message sent!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <Badge tone="blue">SUPPORT</Badge>
      <Text style={styles.h1}>Contact Us</Text>

      {sentId ? (
        <Card style={[styles.card, { alignItems: "center", padding: 24 }]}>
          <CheckCircle2 size={44} color={COLORS.emerald} />
          <Text style={styles.cardTitle}>We received your message!</Text>
          <Text style={styles.sub}>Ref: {sentId}</Text>
          <Button variant="secondary" onPress={() => setSentId(null)}>Send Another</Button>
        </Card>
      ) : (
        <Card style={styles.card}>
          <Field label="Name" required><Input value={name} onChangeText={setName} /></Field>
          <Field label="Email" required><Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" /></Field>
          <Field label="Topic">
            <SelectPicker
              value={topic}
              onChange={setTopic}
              options={[
                { label: "General Support", value: "support" },
                { label: "Hosting & Organizers", value: "organizer" },
                { label: "Payments & Payouts", value: "payments" },
                { label: "University / Enterprise", value: "enterprise" },
              ]}
            />
          </Field>
          <Field label="Subject"><Input value={subject} onChangeText={setSubject} placeholder="How can we help?" /></Field>
          <Field label="Message" required><Textarea value={message} onChangeText={setMessage} rows={4} /></Field>
          <Button variant="primary" fullWidth loading={sending} onPress={submit}>Send Message</Button>
        </Card>
      )}

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Direct Email</Text>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Mail size={14} color={COLORS.brand} />}
          onPress={() => openExternalUrl("mailto:support@innovationhacks.in")}
        >
          support@innovationhacks.in
        </Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  card: { padding: 16, gap: 12 },
  cardTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  sub: { fontFamily: FONTS.mono, fontSize: 12.5, color: COLORS.textSecondary },
});
