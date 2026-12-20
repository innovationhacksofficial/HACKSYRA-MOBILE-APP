import React, { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { collection, query, where } from "firebase/firestore";
import { Gavel, Star } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Markdown } from "@/components/Markdown";
import { Badge, Button, Card, CardSkeleton, EmptyState, Field, Input, PageHeader, Sheet, StatusBadge, SwitchRow, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { openExternalUrl } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

interface Criterion {
  id?: string;
  name: string;
  weight: number;
  description?: string;
}

interface SubmissionItem {
  id: string;
  title?: string;
  projectTitle?: string;
  teamName?: string;
  tagline?: string;
  description?: string;
  githubUrl?: string;
  liveUrl?: string;
  videoUrl?: string;
  technologies?: string[];
}

interface AssignedHackathon {
  id: string;
  name: string;
  blindJudging?: boolean;
  judgingCriteria?: Criterion[];
  submissions?: SubmissionItem[];
}

interface DiscoverHackathon {
  id: string;
  name: string;
  organizerName?: string;
  organizerEmail?: string;
  tagline?: string;
  status?: string;
}

export function JudgePortalMobile({ filter }: { filter: "all" | "completed" | "request" }) {
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;

  const { data, isLoading } = useQuery({
    queryKey: ["judge-portal-mobile", uid ?? null],
    enabled: Boolean(uid),
    queryFn: () =>
      api<{ hackathons: AssignedHackathon[]; discoverHackathons?: DiscoverHackathon[] }>("/api/judge/assignments"),
  });

  const { data: evals } = useLiveQuery<{
    id: string;
    submissionId: string;
    isDraft?: boolean;
    totalScore?: number;
    comments?: string;
    hasConflict?: boolean;
    scores?: { criterionId: string; score: number }[];
  }>(
    ["judge-evals-mobile", uid ?? null],
    uid && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.EVALUATIONS), where("judgeId", "==", uid))
      : null
  );

  const evalBySub = useMemo(() => {
    const map = new Map<string, {
      isDraft?: boolean;
      totalScore?: number;
      comments?: string;
      hasConflict?: boolean;
      scores?: { criterionId: string; score: number }[];
    }>();
    (evals ?? []).forEach((e) => map.set(e.submissionId, e));
    return map;
  }, [evals]);

  function openSubmission(s: SubmissionItem) {
    const ev = evalBySub.get(s.id);
    const nextStars: Record<string, number> = {};
    (ev?.scores ?? []).forEach((sc) => {
      nextStars[sc.criterionId] = sc.score;
    });
    setStars(nextStars);
    setComments(ev?.comments ?? "");
    setConflict(Boolean(ev?.hasConflict));
    setSelectedSub(s);
  }

  const [selectedHackIdx, setSelectedHackIdx] = useState(0);
  const [selectedSub, setSelectedSub] = useState<SubmissionItem | null>(null);
  const [evalTab, setEvalTab] = useState<"project" | "rubric">("rubric");
  const [stars, setStars] = useState<Record<string, number>>({});
  const [comments, setComments] = useState("");
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);

  // Request modal state
  const [reqTarget, setReqTarget] = useState<DiscoverHackathon | null>(null);
  const [reqExpertise, setReqExpertise] = useState("");
  const [reqLinkedin, setReqLinkedin] = useState("");
  const [reqNote, setReqNote] = useState("");

  if (isLoading) return <View style={{ padding: 16 }}><CardSkeleton label="Loading judge portal..." /></View>;

  if (filter === "request") {
    const discover = data?.discoverHackathons ?? [];
    async function submitRequest() {
      if (!reqTarget) return;
      try {
        await api("/api/judge/request", {
          method: "POST",
          body: { hackathonId: reqTarget.id, expertise: reqExpertise.trim(), linkedinUrl: reqLinkedin.trim(), note: reqNote.trim() },
        });
        toast.success("Judging request sent!");
        setReqTarget(null);
      } catch (err) {
        toast.error(friendlyErrorMessage(err));
      }
    }

    return (
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
        <PageHeader title="Request Judging" subtitle="Apply to evaluate live hackathons." />
        {discover.length === 0 ? (
          <EmptyState icon={<Gavel size={24} color={COLORS.brand} />} title="No open judge calls right now" />
        ) : (
          discover.map((h) => (
            <Card key={h.id} style={styles.card}>
              <Text style={styles.title}>{h.name}</Text>
              <Text style={styles.meta}>By {h.organizerName || "Organizer"}</Text>
              {h.tagline ? <Text style={styles.meta}>{h.tagline}</Text> : null}
              <Button variant="primary" size="sm" onPress={() => setReqTarget(h)}>Request Judging Permission</Button>
            </Card>
          ))
        )}

        <Sheet
          open={Boolean(reqTarget)}
          onClose={() => setReqTarget(null)}
          title={reqTarget ? `Judge ${reqTarget.name}` : "Request"}
          footer={<Button variant="primary" fullWidth onPress={submitRequest}>Send Request</Button>}
        >
          <View style={{ gap: 12 }}>
            <Field label="Expertise / Role"><Input value={reqExpertise} onChangeText={setReqExpertise} placeholder="Senior AI Engineer" /></Field>
            <Field label="LinkedIn URL"><Input value={reqLinkedin} onChangeText={setReqLinkedin} autoCapitalize="none" /></Field>
            <Field label="Message"><Textarea value={reqNote} onChangeText={setReqNote} rows={3} /></Field>
          </View>
        </Sheet>
      </ScrollView>
    );
  }

  const hackathons = data?.hackathons ?? [];
  const activeHack = hackathons[selectedHackIdx] ?? hackathons[0];
  if (!activeHack) {
    return (
      <View style={{ padding: 16, flex: 1, backgroundColor: COLORS.bgApp }}>
        <EmptyState icon={<Gavel size={24} color={COLORS.brand} />} title="No assigned hackathons yet" description="Use Request Judging to apply for an event." />
      </View>
    );
  }

  const criteria = activeHack.judgingCriteria?.length
    ? activeHack.judgingCriteria
    : [{ name: "Innovation", weight: 40 }, { name: "Execution", weight: 40 }, { name: "Presentation", weight: 20 }];

  const subs = (activeHack.submissions ?? []).filter((s) => {
    const ev = evalBySub.get(s.id);
    if (filter === "completed") return Boolean(ev && !ev.isDraft);
    return true;
  });

  if (selectedSub) {
    const weightedTotal = criteria.reduce((sum, c, idx) => {
      const cId = c.id || c.name.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `c_${idx}`;
      const st = stars[cId] ?? 0;
      return sum + (st / 5) * c.weight;
    }, 0);

    async function saveEval(submit: boolean) {
      setSaving(true);
      try {
        await api("/api/judge/evaluate", {
          method: "POST",
          body: {
            hackathonId: activeHack.id,
            submissionId: selectedSub!.id,
            scores: criteria.map((c, idx) => {
              const cId = c.id || c.name.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `c_${idx}`;
              return { criterionId: cId, score: stars[cId] ?? 0 };
            }),
            comments: comments.trim() || undefined,
            hasConflict: conflict,
            submit,
          },
        });
        toast.success(submit ? "Evaluation submitted!" : "Draft saved");
        if (submit) setSelectedSub(null);
      } catch (err) {
        toast.error(friendlyErrorMessage(err));
      } finally {
        setSaving(false);
      }
    }

    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
        <Button variant="ghost" size="sm" onPress={() => setSelectedSub(null)}>← All Projects ({subs.length})</Button>
        <Text style={styles.title}>{selectedSub.projectTitle || selectedSub.title}</Text>
        {!activeHack.blindJudging && selectedSub.teamName ? <Badge tone="blue">{selectedSub.teamName}</Badge> : <Badge tone="violet">Blind Judging</Badge>}

        <Tabs
          value={evalTab}
          onChange={setEvalTab}
          items={[
            { key: "rubric", label: "5-Star Rubric" },
            { key: "project", label: "Project Details" },
          ]}
        />

        {evalTab === "project" ? (
          <Card style={styles.card}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {selectedSub.liveUrl ? <Button variant="primary" size="sm" onPress={() => openExternalUrl(selectedSub.liveUrl!)}>Live Demo</Button> : null}
              {selectedSub.githubUrl ? <Button variant="secondary" size="sm" onPress={() => openExternalUrl(selectedSub.githubUrl!)}>GitHub</Button> : null}
              {selectedSub.videoUrl ? <Button variant="danger" size="sm" onPress={() => openExternalUrl(selectedSub.videoUrl!)}>Demo Video</Button> : null}
            </View>
            <Markdown content={selectedSub.description || selectedSub.tagline || "No details provided."} />
          </Card>
        ) : (
          <Card strong style={styles.card}>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>Live Weighted Score</Text>
              <Badge tone="amber">{weightedTotal.toFixed(1)} / 100</Badge>
            </View>
            {criteria.map((c, idx) => {
              const cId = c.id || c.name.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `c_${idx}`;
              const current = stars[cId] ?? 0;
              return (
                <View key={cId} style={styles.critBox}>
                  <View style={styles.scoreRow}>
                    <Text style={styles.critName}>{c.name}</Text>
                    <Badge tone="violet">{c.weight}%</Badge>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {[1, 2, 3, 4, 5].map((st) => (
                      <Pressable
                        key={st}
                        accessibilityLabel={`Rate ${c.name} ${st} out of 5`}
                        onPress={() => setStars((prev) => ({ ...prev, [cId]: st }))}
                        style={[styles.starBtn, st <= current && styles.starBtnActive]}
                      >
                        <Star size={18} color={st <= current ? COLORS.amber : COLORS.textSubtle} fill={st <= current ? COLORS.amber : "none"} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
            <SwitchRow label="Conflict of interest (recuse)" value={conflict} onValueChange={setConflict} />
            <Field label="Judge Feedback (optional)"><Textarea value={comments} onChangeText={setComments} rows={3} /></Field>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button variant="secondary" style={{ flex: 1 }} fullWidth loading={saving} onPress={() => saveEval(false)}>Save Draft</Button>
              <Button variant="primary" style={{ flex: 1 }} fullWidth loading={saving} onPress={() => saveEval(true)}>Submit Score</Button>
            </View>
          </Card>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title={filter === "completed" ? "Evaluation History" : "Current Judging"}
        badge={activeHack.blindJudging ? <Badge tone="violet">Blind Mode</Badge> : undefined}
      />
      {hackathons.length > 1 ? (
        <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {hackathons.map((h, i) => (
            <Pressable key={h.id} onPress={() => setSelectedHackIdx(i)} style={[styles.hPill, i === selectedHackIdx && styles.hPillActive]}>
              <Text style={[styles.hPillText, i === selectedHackIdx && { color: COLORS.brand }]}>{h.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {subs.length === 0 ? (
        <EmptyState icon={<Gavel size={24} color={COLORS.brand} />} title="No submissions to display" />
      ) : (
        subs.map((s, idx) => {
          const ev = evalBySub.get(s.id);
          return (
            <Card key={s.id} style={styles.card} onPress={() => openSubmission(s)}>
              <View style={styles.scoreRow}>
                <Badge tone="gray">Project #{idx + 1}</Badge>
                {ev && !ev.isDraft ? (
                  <Badge tone="green">Scored{ev.totalScore !== undefined ? ` · ${ev.totalScore.toFixed(1)}` : ""}</Badge>
                ) : (
                  <StatusBadge status={ev?.isDraft ? "draft" : "pending"} label={ev?.isDraft ? "Draft" : "Pending"} />
                )}
              </View>
              <Text style={styles.title}>{s.projectTitle || s.title}</Text>
              {!activeHack.blindJudging && s.teamName ? <Text style={styles.meta}>{s.teamName}</Text> : null}
              {s.tagline ? <Text style={styles.meta} numberOfLines={2}>{s.tagline}</Text> : null}
              <Button variant="primary" size="sm" onPress={() => openSubmission(s)}>
                {ev && !ev.isDraft ? "Edit Evaluation" : "Evaluate Project"}
              </Button>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 8 },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary },
  scoreRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  scoreLabel: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  critBox: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  critName: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.text },
  starBtn: { flex: 1, height: 40, borderRadius: 12, backgroundColor: COLORS.surface3, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border },
  starBtnActive: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberBorder },
  hPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.border },
  hPillActive: { backgroundColor: COLORS.brand50, borderColor: COLORS.brand },
  hPillText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.slate700 },
});
