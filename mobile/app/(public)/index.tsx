import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Svg, { Path } from "react-native-svg";
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Hammer,
  Rocket,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react-native";
import { formatPaise } from "@/lib/format";
import { computeLiveStatus } from "@shared/lib/domain/status";
import { HackathonCard } from "@/components/HackathonCard";
import { Badge, Button, Card, CardSkeleton, EmptyState, Tabs } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useListedHackathons, usePlatformStats } from "@/lib/hooks";
import { COLORS, FONTS, GRADIENTS, RADIUS } from "@/theme/tokens";

const HERO_IMG = require("../../assets/hacksyra-hero-team.webp");

const HOME_FAQS = [
  {
    q: "Is joining hackathons on HACKSYRA free?",
    a: "Yes! Discovering hackathons, creating builder profiles, forming teams, and submitting projects are free. Individual paid events show their transparent fee upfront.",
  },
  {
    q: "How quickly can I host a hackathon?",
    a: "Launch in minutes using the 8-step organizer wizard with built-in registrations, QR check-in, judging rubrics, and verifiable certificates.",
  },
  {
    q: "Do I get verified certificates?",
    a: "Yes — every issued certificate receives a permanent serial number and public verification page at /verify/[serial].",
  },
  {
    q: "How does judging work?",
    a: "Organizers assign weighted rubric criteria, toggle Blind Judging mode, and invite judges who score submissions on a 1–5 star scale.",
  },
];

const STEPS = [
  { num: "STEP 01", title: "Configure Event", desc: "Set details, themes, rules, timeline & timezone in minutes.", color: "#1565D8", bg: "#EEF4FF" },
  { num: "STEP 02", title: "Open Registrations", desc: "Accept solo or team signups with optional Razorpay tickets & QR passes.", color: "#D97706", bg: "#FFFBEB" },
  { num: "STEP 03", title: "Judge Transparently", desc: "Blind judging, weighted rubrics & instant conflict recusal.", color: "#4F46E5", bg: "#EEF2FF" },
  { num: "STEP 04", title: "Crown & Certify", desc: "Announce winners, share to WhatsApp & issue verified PDF certificates.", color: "#059669", bg: "#ECFDF5" },
];

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { data: stats } = usePlatformStats();
  const { data: hackathons, isLoading } = useListedHackathons({ limit: 36 });

  const [tab, setTab] = useState<"all" | "featured" | "live" | "ending" | "upcoming">("all");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const filtered = useMemo(() => {
    const list = hackathons ?? [];
    if (tab === "featured") return list.filter((h) => h.isFeatured);
    if (tab === "live") {
      return list.filter((h) => {
        const s = computeLiveStatus(h as unknown as Parameters<typeof computeLiveStatus>[0]);
        return s === "registration_open" || s === "ongoing";
      });
    }
    if (tab === "upcoming") {
      return list.filter((h) => {
        const s = computeLiveStatus(h as unknown as Parameters<typeof computeLiveStatus>[0]);
        return s === "published" || s === "approved";
      });
    }
    if (tab === "ending") {
      return [...list].slice(0, 6);
    }
    return list;
  }, [hackathons, tab]);

  const hostHref = firebaseUser ? "/(organizer)/create" : "/(auth)/signup";

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ paddingBottom: 32 }}>
      {/* HERO matching HomeHero.tsx */}
      <LinearGradient colors={[...GRADIENTS.hero]} style={styles.hero}>
        <View style={styles.heroImgWrap}>
          <Image source={HERO_IMG} style={styles.heroImg} contentFit="cover" />
        </View>

        <View style={styles.heroContent}>
          <Pressable
            onPress={() => router.push(hostHref as never)}
            style={styles.promoPill}
          >
            <Sparkles size={13} color={COLORS.electric} />
            <Text style={styles.promoPillText}>Host your hackathon in minutes · ₹0 setup</Text>
          </Pressable>

          <Text style={styles.heroTitle}>
            Discover, Build &amp; Win{" "}
            <Text style={{ color: COLORS.brand }}>Global Hackathons</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            One lightweight ecosystem for builders, dream teams, judges, and organizers — powered by Innovation Hacks.
          </Text>

          <View style={styles.ctaRow}>
            <Button
              variant="primary"
              size="md"
              rightIcon={<ArrowRight size={15} color={COLORS.white} />}
              onPress={() => router.push("/(public)/hackathons" as never)}
              style={{ flex: 1 }}
              fullWidth
            >
              Explore Events
            </Button>
            <Button
              variant="outline"
              size="md"
              onPress={() => router.push(hostHref as never)}
              style={{ flex: 1 }}
              fullWidth
            >
              Host Event
            </Button>
          </View>

          {/* 5-icon feature strip */}
          <View style={styles.iconStrip}>
            {[
              { label: "Build", icon: Hammer },
              { label: "Team Up", icon: Users },
              { label: "Compete", icon: Zap },
              { label: "Win", icon: Trophy },
              { label: "Global", icon: Globe },
            ].map((it) => {
              const Icon = it.icon;
              return (
                <View key={it.label} style={styles.stripItem}>
                  <View style={styles.stripTile}>
                    <Icon size={15} color={COLORS.brand} />
                  </View>
                  <Text style={styles.stripLbl}>{it.label}</Text>
                </View>
              );
            })}
          </View>

          {/* 2x2 Glass stat cards */}
          <View style={styles.statsGrid}>
            {[
              { lbl: "Live Hackathons", val: stats?.liveHackathons ?? 0 },
              { lbl: "Builders", val: stats?.users ?? 0 },
              { lbl: "Prizes Listed", val: formatPaise(stats?.totalPrizePoolInPaise ?? 0, "INR", true) },
              { lbl: "Registrations", val: stats?.totalRegistrations ?? 0 },
            ].map((s) => (
              <View key={s.lbl} style={styles.glassStat}>
                <Text style={styles.glassStatVal} numberOfLines={1}>
                  {typeof s.val === "number" ? s.val.toLocaleString("en-IN") : s.val}
                </Text>
                <Text style={styles.glassStatLbl}>{s.lbl}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Bottom ocean-blue wave SVG */}
        <Svg width={width} height={28} viewBox={`0 0 ${width} 28`} style={{ marginTop: 8 }}>
          <Path
            d={`M0,16 Q${width * 0.25},0 ${width * 0.5},14 T${width},10 L${width},28 L0,28 Z`}
            fill="#FFFFFF"
          />
        </Svg>
      </LinearGradient>

      {/* LIVE HACKATHON SECTIONS */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Badge tone="blue">DISCOVER LIVE</Badge>
          <Text style={styles.sectionTitle}>Active Hackathons</Text>
          <Text style={styles.sectionSub}>Filter live sprints, featured challenges, and upcoming launches.</Text>
        </View>

        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: "all", label: "All live" },
            { key: "featured", label: "Featured" },
            { key: "live", label: "Live now" },
            { key: "ending", label: "Ending soon" },
            { key: "upcoming", label: "Upcoming" },
          ]}
        />

        {isLoading ? (
          <CardSkeleton label="Loading hackathons..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Trophy size={24} color={COLORS.brand} />}
            title="No hackathons in this tab yet"
            description="Check All live events or launch your own hackathon in minutes."
            action={
              <Button variant="primary" size="sm" onPress={() => router.push("/(public)/hackathons" as never)}>
                Browse Directory
              </Button>
            }
          />
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.slice(0, 8).map((h) => (
              <HackathonCard key={h.id} hackathon={h} variant="row" />
            ))}
            <Button
              variant="secondary"
              fullWidth
              rightIcon={<ArrowRight size={15} color={COLORS.text} />}
              onPress={() => router.push("/(public)/hackathons" as never)}
            >
              View All Hackathons
            </Button>
          </View>
        )}
      </View>

      {/* HOW HOSTING WORKS */}
      <View style={[styles.section, styles.tintedSection]}>
        <Badge tone="violet">FOR ORGANIZERS</Badge>
        <Text style={styles.sectionTitle}>How Hosting Works</Text>
        <View style={{ gap: 12 }}>
          {STEPS.map((st) => (
            <Card key={st.num} style={styles.stepCard}>
              <View style={[styles.stepBadge, { backgroundColor: st.bg }]}>
                <Text style={[styles.stepNum, { color: st.color }]}>{st.num}</Text>
              </View>
              <Text style={styles.stepTitle}>{st.title}</Text>
              <Text style={styles.stepDesc}>{st.desc}</Text>
            </Card>
          ))}
        </View>
      </View>

      {/* FAQ ACCORDION */}
      <View style={styles.section}>
        <Badge tone="aqua">FAQ</Badge>
        <Text style={styles.sectionTitle}>Frequently Asked</Text>
        <View style={{ gap: 10 }}>
          {HOME_FAQS.map((f, idx) => {
            const open = openFaq === idx;
            return (
              <Pressable
                key={f.q}
                onPress={() => setOpenFaq(open ? null : idx)}
                style={[styles.faqItem, open && styles.faqItemOpen]}
              >
                <View style={styles.faqHead}>
                  <Text style={styles.faqQ}>{f.q}</Text>
                  <ChevronDown
                    size={18}
                    color={COLORS.brand}
                    style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
                  />
                </View>
                {open ? <Text style={styles.faqA}>{f.a}</Text> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* FINAL CTA BANNER */}
      <View style={{ paddingHorizontal: 16 }}>
        <LinearGradient colors={[...GRADIENTS.ctaDark]} style={styles.ctaBanner}>
          <Rocket size={30} color={COLORS.white} />
          <Text style={styles.ctaBannerTitle}>Ready to build or host?</Text>
          <Text style={styles.ctaBannerSub}>
            Join thousands of developers shipping winning products worldwide on HACKSYRA.
          </Text>
          <View style={styles.ctaBannerBtns}>
            <Button
              variant="secondary"
              size="md"
              onPress={() => router.push("/(public)/hackathons" as never)}
              style={{ flex: 1 }}
              fullWidth
            >
              Explore
            </Button>
            <Button
              variant="aqua"
              size="md"
              onPress={() => router.push(hostHref as never)}
              style={{ flex: 1 }}
              fullWidth
            >
              Host Free
            </Button>
          </View>
        </LinearGradient>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.white },
  hero: { overflow: "hidden" },
  heroImgWrap: { width: "100%", aspectRatio: 16 / 9.5, backgroundColor: COLORS.brand50 },
  heroImg: { width: "100%", height: "100%" },
  heroContent: { padding: 18, gap: 12 },
  promoPill: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.brand200,
  },
  promoPillText: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: COLORS.electric },
  heroTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    lineHeight: 35,
    color: COLORS.heading,
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  ctaRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  iconStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  stripItem: { alignItems: "center", gap: 4 },
  stripTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stripLbl: { fontFamily: FONTS.bodyBold, fontSize: 10.5, color: COLORS.slate700 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  glassStat: {
    width: "47.5%",
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.brand200,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  glassStatVal: { fontFamily: FONTS.stats, fontSize: 20, color: COLORS.heading },
  glassStatLbl: { fontFamily: FONTS.bodySemi, fontSize: 11, color: COLORS.textSecondary },
  section: { paddingHorizontal: 16, paddingVertical: 22, gap: 12 },
  tintedSection: {
    backgroundColor: COLORS.bgApp,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  sectionHead: { gap: 6 },
  sectionTitle: { fontFamily: FONTS.displayExtra, fontSize: 22, color: COLORS.heading, letterSpacing: -0.4 },
  sectionSub: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary },
  stepCard: { padding: 16, gap: 6 },
  stepBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.pill },
  stepNum: { fontFamily: FONTS.bodyBold, fontSize: 10.5, letterSpacing: 0.7 },
  stepTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  stepDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  faqItem: {
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: COLORS.borderSoft,
    backgroundColor: COLORS.white,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 8,
  },
  faqItemOpen: {
    borderRadius: 24,
    borderColor: COLORS.brand200,
    backgroundColor: "rgba(238,244,255,0.4)",
  },
  faqHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  faqQ: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  faqA: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary },
  ctaBanner: {
    borderRadius: RADIUS.cta,
    padding: 24,
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  ctaBannerTitle: { fontFamily: FONTS.displayExtra, fontSize: 22, color: COLORS.white, textAlign: "center" },
  ctaBannerSub: { fontFamily: FONTS.bodyMedium, fontSize: 13.5, color: "rgba(255,255,255,0.9)", textAlign: "center", lineHeight: 20 },
  ctaBannerBtns: { flexDirection: "row", gap: 10, width: "100%", marginTop: 6 },
});
