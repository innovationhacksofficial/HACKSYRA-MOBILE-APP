import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Code2, ExternalLink, Play } from "lucide-react-native";
import { Markdown } from "@/components/Markdown";
import { Avatar, Badge, Button, Card, CardSkeleton, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { openExternalUrl } from "@/lib/files";
import { COLORS, FONTS } from "@/theme/tokens";

interface ShowcaseResponse {
  project?: {
    id: string;
    title: string;
    tagline?: string;
    description?: string;
    coverImage?: string;
    githubUrl?: string;
    liveUrl?: string;
    videoUrl?: string;
    technologies?: string[];
  };
  teamMembers?: { displayName?: string; username?: string; photoURL?: string; isLead?: boolean }[];
  canEdit?: boolean;
}

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading } = useQuery({
    queryKey: ["project-showcase", id],
    enabled: Boolean(id),
    queryFn: () => api<ShowcaseResponse>(`/api/projects/${id}/showcase`),
  });

  if (isLoading) return <View style={styles.pad}><CardSkeleton label="Loading project..." /></View>;
  const p = data?.project;
  if (!p) return <View style={styles.pad}><EmptyState icon={<Code2 size={24} color={COLORS.brand} />} title="Project not found" /></View>;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ paddingBottom: 36 }}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ArrowLeft size={16} color={COLORS.brand} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <LinearGradient colors={["#F8FBFF", "#EEF4FF"]} style={styles.hero}>
        {p.coverImage ? <Image source={{ uri: p.coverImage }} style={styles.cover} contentFit="cover" /> : null}
        <Text style={styles.title}>{p.title}</Text>
        {p.tagline ? <Text style={styles.tagline}>{p.tagline}</Text> : null}
        <View style={styles.linkBtns}>
          {p.liveUrl ? (
            <Button variant="primary" size="sm" leftIcon={<ExternalLink size={14} color={COLORS.white} />} onPress={() => openExternalUrl(p.liveUrl!)}>
              Live Demo
            </Button>
          ) : null}
          {p.githubUrl ? (
            <Button variant="secondary" size="sm" leftIcon={<Code2 size={14} color={COLORS.text} />} onPress={() => openExternalUrl(p.githubUrl!)}>
              GitHub
            </Button>
          ) : null}
          {p.videoUrl ? (
            <Button variant="danger" size="sm" leftIcon={<Play size={14} color={COLORS.white} />} onPress={() => openExternalUrl(p.videoUrl!)}>
              Demo Video
            </Button>
          ) : null}
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {(p.technologies ?? []).length > 0 ? (
          <Card style={styles.card}>
            <Text style={styles.secTitle}>Built With</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(p.technologies ?? []).map((t) => (
                <Badge key={t} tone="blue">{t}</Badge>
              ))}
            </View>
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Text style={styles.secTitle}>Story</Text>
          <Markdown content={p.description || "No description provided yet."} />
        </Card>

        {(data?.teamMembers ?? []).length > 0 ? (
          <Card style={styles.card}>
            <Text style={styles.secTitle}>Created By</Text>
            {(data?.teamMembers ?? []).map((m, i) => (
              <View key={i} style={styles.memberRow}>
                <Avatar name={m.displayName || m.username || "B"} src={m.photoURL} size="sm" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{m.displayName || m.username}</Text>
                  {m.username ? <Text style={styles.memberHandle}>@{m.username}</Text> : null}
                </View>
                {m.isLead ? <Badge tone="amber">Lead</Badge> : null}
              </View>
            ))}
          </Card>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, padding: 14, backgroundColor: COLORS.white },
  backText: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.brand },
  hero: { padding: 16, gap: 10, borderBottomWidth: 1, borderBottomColor: COLORS.borderSoft },
  cover: { width: "100%", aspectRatio: 16 / 9, borderRadius: 18, backgroundColor: COLORS.white },
  title: { fontFamily: FONTS.displayExtra, fontSize: 23, color: COLORS.heading },
  tagline: { fontFamily: FONTS.bodyMedium, fontSize: 13.5, color: COLORS.textSecondary },
  linkBtns: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  body: { padding: 16, gap: 14 },
  card: { padding: 16, gap: 10 },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  memberName: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  memberHandle: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.textMuted },
});
