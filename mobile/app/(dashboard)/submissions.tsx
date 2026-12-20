import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { Send } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, CardSkeleton, EmptyState, Field, PageHeader, SelectPicker, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function SubmissionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ projectId?: string; hackathonId?: string }>();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: regs } = useLiveQuery<Record<string, unknown>>(
    ["sub-regs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", uid)) : null
  );
  const { data: projects } = useLiveQuery<Record<string, unknown>>(
    ["sub-projs", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.PROJECTS), where("memberIds", "array-contains", uid)) : null
  );
  const { data: submissions, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["sub-list", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.SUBMISSIONS), where("memberIds", "array-contains", uid)) : null
  );

  const [hackathonId, setHackathonId] = useState(params.hackathonId || "");
  const [projectId, setProjectId] = useState(params.projectId || "");
  const [submitting, setSubmitting] = useState(false);

  async function submitEntry() {
    if (!hackathonId || !projectId) return toast.error("Select both a hackathon and a project.");
    setSubmitting(true);
    try {
      await api("/api/submissions/submit", { method: "POST", body: { hackathonId, projectId, trackIds: ["general"] } });
      toast.success("Project submitted!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function withdraw(id: string) {
    try {
      await api(`/api/submissions/${id}/withdraw`, { method: "POST" });
      toast.success("Submission withdrawn.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader title="Project Submissions" />
      <Card style={styles.card}>
        <Text style={styles.secTitle}>Submit / Update Entry</Text>
        <Field label="Registered Hackathon" required>
          <SelectPicker
            value={hackathonId}
            onChange={setHackathonId}
            options={(regs ?? []).filter((r) => r.status !== "cancelled").map((r) => ({ label: String(r.hackathonName || r.hackathonId), value: String(r.hackathonId) }))}
          />
        </Field>
        <Field label="Project" required>
          <SelectPicker
            value={projectId}
            onChange={setProjectId}
            options={(projects ?? []).map((p) => ({ label: String(p.title || p.id), value: String(p.id) }))}
          />
        </Field>
        <Button variant="primary" fullWidth loading={submitting} onPress={submitEntry}>Submit Entry</Button>
      </Card>

      <Text style={styles.secTitle}>Your Submissions</Text>
      {isLoading ? (
        <CardSkeleton />
      ) : (submissions ?? []).length === 0 ? (
        <EmptyState icon={<Send size={24} color={COLORS.brand} />} title="No submissions yet" />
      ) : (
        (submissions ?? []).map((s) => (
          <Card key={String(s.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{String(s.projectTitle || s.title || "Submission")}</Text>
              <StatusBadge status={String(s.status || "submitted")} />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {s.rank ? <Badge tone="amber">Rank #{String(s.rank)}</Badge> : null}
              {s.averageScore !== undefined ? <Badge tone="blue">Score: {Number(s.averageScore).toFixed(1)}</Badge> : null}
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {s.projectId ? <Button variant="secondary" size="sm" onPress={() => router.push(`/(public)/projects/${s.projectId}` as never)}>Preview</Button> : null}
              <Button variant="danger" size="sm" onPress={() => withdraw(String(s.id))}>Withdraw</Button>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
});
