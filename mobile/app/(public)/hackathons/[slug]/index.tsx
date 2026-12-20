import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, deleteDoc, doc, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  MapPin,
  Share2,
  Trophy,
  Users,
} from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { formatPaise } from "@/lib/format";
import { computeLiveStatus } from "@shared/lib/domain/status";
import { buildIcsContent } from "@shared/lib/domain/calendar";
import { Markdown } from "@/components/Markdown";
import { Badge, Button, Card, CardSkeleton, Countdown, EmptyState, StatusBadge, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { mobileEnv } from "@/lib/env";
import { exportTextFile, openExternalUrl, shareText } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useHackathonBySlug } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, GRADIENTS, RADIUS } from "@/theme/tokens";

type DetailTab = "overview" | "prizes" | "winners" | "schedule" | "judges" | "teams" | "projects" | "rules";

export default function HackathonDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const { data: h, isLoading } = useHackathonBySlug(slug);
  const [tab, setTab] = useState<DetailTab>("overview");

  const { data: winners } = useLiveQuery<Record<string, unknown>>(
    ["winners", h?.id ?? null],
    h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.WINNERS), where("hackathonId", "==", h.id))
      : null
  );
  const { data: bookmarks } = useLiveQuery<{ id: string }>(
    ["bm-one", firebaseUser?.uid ?? null, h?.id ?? null],
    firebaseUser && h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.BOOKMARKS), where("userId", "==", firebaseUser.uid), where("hackathonId", "==", h.id))
      : null
  );
  const { data: myRegs } = useLiveQuery<Record<string, unknown>>(
    ["my-reg-h", firebaseUser?.uid ?? null, h?.id ?? null],
    firebaseUser && h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", firebaseUser.uid), where("hackathonId", "==", h.id))
      : null
  );
  const { data: publicTeams } = useLiveQuery<Record<string, unknown>>(
    ["pub-teams", h?.id ?? null],
    h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.TEAMS), where("hackathonId", "==", h.id), where("isPublic", "==", true))
      : null
  );

  const isBookmarked = (bookmarks ?? []).length > 0;
  const activeReg = useMemo(() => (myRegs ?? []).find((r) => r.status !== "cancelled"), [myRegs]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, padding: 16, backgroundColor: COLORS.bgApp }}>
        <CardSkeleton label="Loading hackathon details..." />
      </View>
    );
  }
  if (!h) {
    return (
      <View style={{ flex: 1, padding: 16, backgroundColor: COLORS.bgApp }}>
        <EmptyState
          icon={<Trophy size={24} color={COLORS.brand} />}
          title="Hackathon not found"
          description="It may have been removed or the link is incorrect."
          action={<Button variant="primary" size="sm" onPress={() => router.back()}>Go Back</Button>}
        />
      </View>
    );
  }

  const liveStatus = computeLiveStatus(h as unknown as Parameters<typeof computeLiveStatus>[0]);
  const isFree = h.isFree ?? (!h.lowestTicketPriceInPaise || h.lowestTicketPriceInPaise <= 0);
  const prizeLabel = h.totalPrizeInPaise && h.totalPrizeInPaise > 0 ? formatPaise(h.totalPrizeInPaise, "INR") : "Certificates";

  async function toggleSave() {
    if (!firebaseUser) return toast.info("Sign in to save this hackathon.");
    try {
      const ref = doc(clientDb(), COLLECTIONS.BOOKMARKS, `${firebaseUser.uid}_${h!.id}`);
      if (isBookmarked) await deleteDoc(ref);
      else await setDoc(ref, { userId: firebaseUser.uid, hackathonId: h!.id, createdAt: serverTimestamp() });
      toast.success(isBookmarked ? "Removed from saved" : "Saved!");
    } catch {
      toast.error("Could not update bookmark.");
    }
  }

  async function handleIcs() {
    try {
      const ics = buildIcsContent({
        uid: `${h!.id}@hacksyra`,
        title: h!.name,
        description: h!.tagline || h!.summary || "",
        start: h!.startDate,
        end: h!.endDate || h!.startDate,
        location: h!.mode === "online" ? "Online" : h!.city || h!.venueName || "",
      });
      await exportTextFile(`${h!.slug || "hackathon"}.ics`, ics || "", "text/calendar");
    } catch {
      toast.error("Could not export calendar event.");
    }
  }

  async function followOrg() {
    if (!firebaseUser) return toast.info("Sign in to follow organizers.");
    try {
      await api("/api/follows", { method: "POST", body: { targetId: h!.organizerId, targetType: "organizer" } });
      toast.success("Following organizer!");
    } catch {
      toast.error("Could not update follow status.");
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ paddingBottom: 36 }}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ArrowLeft size={16} color={COLORS.brand} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      {/* Cover */}
      <View style={styles.coverWrap}>
        {h.coverImage ? (
          <Image source={{ uri: h.coverImage }} style={styles.cover} contentFit="cover" />
        ) : (
          <LinearGradient colors={[...GRADIENTS.primary]} style={styles.cover}>
            <Trophy size={42} color={COLORS.white} />
          </LinearGradient>
        )}
      </View>

      <View style={styles.body}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <StatusBadge status={liveStatus} />
          <Badge tone={isFree ? "green" : "blue"}>{isFree ? "Free Entry" : formatPaise(h.lowestTicketPriceInPaise ?? 0, "INR")}</Badge>
          <Badge tone="aqua">{(h.mode || "online").toUpperCase()}</Badge>
        </View>

        <Text style={styles.title}>{h.name}</Text>
        {h.tagline ? <Text style={styles.tagline}>{h.tagline}</Text> : null}

        {/* Primary CTA card matching HackathonDetailClient */}
        <Card strong style={styles.ctaCard}>
          <View style={styles.kpiRow}>
            <View style={styles.kpiCell}>
              <Text style={styles.kpiVal} numberOfLines={1}>{prizeLabel}</Text>
              <Text style={styles.kpiLbl}>Prize Pool</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCell}>
              <Text style={styles.kpiVal}>{isFree ? "₹0" : formatPaise(h.lowestTicketPriceInPaise ?? 0, "INR")}</Text>
              <Text style={styles.kpiLbl}>Reg. Fee</Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCell}>
              <Text style={styles.kpiVal}>{h.registrationCount ?? 0}</Text>
              <Text style={styles.kpiLbl}>Joined</Text>
            </View>
          </View>

          {h.registrationCloseDate ? <Countdown target={h.registrationCloseDate} /> : null}

          {activeReg ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => router.push("/(dashboard)/tickets" as never)}>
                View Ticket
              </Button>
              <Button variant="secondary" style={{ flex: 1 }} fullWidth onPress={() => router.push(`/(public)/hackathons/${h.slug}/register` as never)}>
                Submit Work
              </Button>
            </View>
          ) : (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onPress={() => router.push(`/(public)/hackathons/${h.slug}/register` as never)}
            >
              {liveStatus === "completed" || liveStatus === "results_announced" ? "Event Ended" : "Register Now"}
            </Button>
          )}

          <View style={styles.actionRow}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Bookmark size={14} color={COLORS.brand} fill={isBookmarked ? COLORS.brand : "none"} />}
              onPress={toggleSave}
              style={{ flex: 1 }}
              fullWidth
            >
              {isBookmarked ? "Saved" : "Save"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Share2 size={14} color={COLORS.text} />}
              onPress={() => shareText(`${h.name} on HACKSYRA — ${mobileEnv.appUrl}/hackathons/${h.slug}`, h.name)}
              style={{ flex: 1 }}
              fullWidth
            >
              Share
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Calendar size={14} color={COLORS.brand} />}
              onPress={handleIcs}
              style={{ flex: 1 }}
              fullWidth
            >
              .ICS
            </Button>
          </View>

          {/* Quick links */}
          <View style={styles.metaLine}>
            <MapPin size={14} color={COLORS.brand} />
            <Text style={styles.metaLineText}>
              {h.mode === "online" ? "Online Worldwide" : [h.venueName, h.city, h.country].filter(Boolean).join(", ") || "Venue TBA"}
            </Text>
          </View>
          <View style={styles.metaLine}>
            <Users size={14} color={COLORS.brand} />
            <Text style={styles.metaLineText}>
              Teams: {h.minTeamSize ?? 1}–{h.maxTeamSize ?? 4} · {h.allowSolo === false ? "Team only" : "Solo allowed"}
            </Text>
          </View>

          <View style={styles.orgRow}>
            <Text style={styles.orgText} numberOfLines={1}>
              By {h.organizerName || "Verified Host"}
            </Text>
            <Button variant="outline" size="sm" onPress={followOrg}>
              Follow
            </Button>
          </View>
        </Card>

        {/* 8 Tabs matching HackathonDetailClient */}
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: "overview", label: "Overview" },
            { key: "prizes", label: "Prizes" },
            { key: "winners", label: "Winners", badge: winners?.length || undefined },
            { key: "schedule", label: "Schedule" },
            { key: "judges", label: "Judges" },
            { key: "teams", label: "Teams", badge: publicTeams?.length || undefined },
            { key: "projects", label: "Projects" },
            { key: "rules", label: "Rules & FAQ" },
          ]}
        />

        {tab === "overview" ? (
          <Card style={styles.tabCard}>
            {h.summary ? <Text style={styles.summary}>{h.summary}</Text> : null}
            <Markdown content={h.description || "Full details coming soon."} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {h.whatsappUrl ? (
                <Button variant="aqua" size="sm" onPress={() => openExternalUrl(h.whatsappUrl!)}>
                  WhatsApp Group
                </Button>
              ) : null}
              {h.discordUrl ? (
                <Button variant="secondary" size="sm" onPress={() => openExternalUrl(h.discordUrl!)}>
                  Discord
                </Button>
              ) : null}
            </View>
          </Card>
        ) : null}

        {tab === "prizes" ? (
          <View style={{ gap: 10 }}>
            {(h.prizes ?? []).length === 0 ? (
              <EmptyState icon={<Trophy size={22} color={COLORS.amber} />} title="Prizes announced soon" />
            ) : (
              (h.prizes ?? []).map((p, idx) => (
                <Card key={idx} style={styles.prizeCard}>
                  <Badge tone="amber">{p.rank ? `#${p.rank}` : `#${idx + 1}`}</Badge>
                  <Text style={styles.prizeTitle}>{p.name}</Text>
                  {p.cashAmount ? (
                    <Text style={styles.prizeAmount}>{formatPaise(p.cashAmount * 100, p.currency || "INR")}</Text>
                  ) : null}
                  {p.description ? <Text style={styles.prizeDesc}>{p.description}</Text> : null}
                </Card>
              ))
            )}
          </View>
        ) : null}

        {tab === "winners" ? (
          <View style={{ gap: 10 }}>
            {(winners ?? []).length === 0 ? (
              <EmptyState icon={<Trophy size={22} color={COLORS.amber} />} title="Winners not announced yet" />
            ) : (
              (winners ?? []).map((w, idx) => (
                <Card key={String(w.id || idx)} style={[styles.prizeCard, { borderColor: COLORS.amberBorder, backgroundColor: COLORS.amberBg }]}>
                  <Badge tone="amber">Rank #{String(w.rank ?? idx + 1)}</Badge>
                  <Text style={styles.prizeTitle}>{String(w.projectTitle || w.teamName || "Winner")}</Text>
                  {w.prizeLabel ? <Text style={styles.prizeDesc}>{String(w.prizeLabel)}</Text> : null}
                </Card>
              ))
            )}
          </View>
        ) : null}

        {tab === "schedule" ? (
          <Card style={styles.tabCard}>
            {[
              { label: "Registration Opens", date: h.registrationOpenDate },
              { label: "Registration Closes", date: h.registrationCloseDate },
              { label: "Submissions Open", date: h.submissionOpenDate },
              { label: "Submissions Close", date: h.submissionCloseDate },
              { label: "Judging Starts", date: h.judgingStartDate },
              { label: "Judging Ends", date: h.judgingEndDate },
              { label: "Winners Announced", date: h.resultsAnnouncementDate },
            ]
              .filter((r) => Boolean(r.date))
              .map((r) => (
                <View key={r.label} style={styles.schedRow}>
                  <Text style={styles.schedLbl}>{r.label}</Text>
                  <Text style={styles.schedVal}>{formatDate(r.date)}</Text>
                </View>
              ))}
          </Card>
        ) : null}

        {tab === "judges" ? (
          <View style={{ gap: 10 }}>
            {(h.judgingCriteria ?? []).length > 0 ? (
              <Card style={styles.tabCard}>
                <Text style={styles.subHeading}>Rubric Weights</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {(h.judgingCriteria ?? []).map((c, idx) => (
                    <Badge key={idx} tone="violet">
                      {c.name} · {c.weight}%
                    </Badge>
                  ))}
                </View>
              </Card>
            ) : null}
            {(h.judgeInvites ?? []).map((j, idx) => (
              <Card key={idx} style={styles.tabCard}>
                <Text style={styles.prizeTitle}>{j.name}</Text>
                {j.title ? <Text style={styles.prizeDesc}>{j.title}</Text> : null}
              </Card>
            ))}
          </View>
        ) : null}

        {tab === "teams" ? (
          <View style={{ gap: 10 }}>
            {(publicTeams ?? []).length === 0 ? (
              <EmptyState title="No public teams yet" description="Register to create a team or find teammates." />
            ) : (
              (publicTeams ?? []).map((t) => (
                <Card key={String(t.id)} style={styles.tabCard}>
                  <Text style={styles.prizeTitle}>{String(t.name || "Team")}</Text>
                  {t.description ? <Text style={styles.prizeDesc}>{String(t.description)}</Text> : null}
                </Card>
              ))
            )}
          </View>
        ) : null}

        {tab === "projects" ? (
          <Card style={styles.tabCard}>
            <Text style={styles.prizeDesc}>View &amp; manage your submitted projects in your dashboard.</Text>
            <Button variant="primary" size="sm" onPress={() => router.push("/(dashboard)/submissions" as never)}>
              Open Submissions
            </Button>
          </Card>
        ) : null}

        {tab === "rules" ? (
          <Card style={styles.tabCard}>
            <Markdown content={h.rules || "Follow standard fair-play and original-work guidelines."} />
            {(h.faq ?? []).map((f, idx) => (
              <View key={idx} style={{ borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, gap: 4 }}>
                <Text style={styles.prizeTitle}>{f.question}</Text>
                <Text style={styles.prizeDesc}>{f.answer}</Text>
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
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, padding: 14, backgroundColor: COLORS.white },
  backText: { fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.brand },
  coverWrap: { width: "100%", aspectRatio: 16 / 9, backgroundColor: COLORS.brand50 },
  cover: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  body: { padding: 16, gap: 14 },
  title: { fontFamily: FONTS.displayExtra, fontSize: 24, lineHeight: 30, color: COLORS.heading },
  tagline: { fontFamily: FONTS.bodyMedium, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  ctaCard: { padding: 16, gap: 12 },
  kpiRow: { flexDirection: "row", alignItems: "center" },
  kpiCell: { flex: 1, alignItems: "center", gap: 2 },
  kpiVal: { fontFamily: FONTS.stats, fontSize: 15.5, color: COLORS.heading },
  kpiLbl: { fontFamily: FONTS.bodySemi, fontSize: 10.5, color: COLORS.textMuted },
  kpiDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  actionRow: { flexDirection: "row", gap: 8 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaLineText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.slate700, flex: 1 },
  orgRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  orgText: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.heading },
  tabCard: { padding: 16, gap: 10 },
  summary: { fontFamily: FONTS.bodyBold, fontSize: 14.5, lineHeight: 21, color: COLORS.heading },
  subHeading: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  prizeCard: { padding: 16, gap: 6 },
  prizeTitle: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  prizeAmount: { fontFamily: FONTS.stats, fontSize: 19, color: COLORS.amberText },
  prizeDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  schedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  schedLbl: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.heading },
  schedVal: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.brand },
});
