import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Badge, Button, Card } from "@/components/ui";
import { usePlatformStats } from "@/lib/hooks";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AboutScreen() {
  const router = useRouter();
  const { data: stats } = usePlatformStats();

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <View style={{ alignItems: "center", gap: 8, paddingVertical: 8 }}>
        <Badge tone="blue">ABOUT HACKSYRA</Badge>
        <Text style={styles.h1}>Built for Global Builders</Text>
        <Text style={styles.sub}>
          HACKSYRA by Innovation Hacks Global Ecosystem Pvt Ltd unites discovery, team formation, judging, and verifiable certificates in one lightweight platform.
        </Text>
      </View>

      {[
        { title: "Open Discovery", desc: "Explore online, hybrid, and campus hackathons with transparent timelines, prizes, and entry fees." },
        { title: "Immutable Submissions", desc: "Structured project stories, demos, repos, and blind rubric evaluation ensure fair outcomes." },
        { title: "Verifiable Credentials", desc: "Every certificate carries a permanent serial URL anyone can verify instantly." },
      ].map((v) => (
        <Card key={v.title} style={styles.card}>
          <Text style={styles.cardTitle}>{v.title}</Text>
          <Text style={styles.cardDesc}>{v.desc}</Text>
        </Card>
      ))}

      <LinearGradient colors={["#EEF4FF", "#FFFFFF"]} style={styles.statsCard}>
        <Text style={styles.cardTitle}>Live Platform Pulse</Text>
        <View style={styles.statsGrid}>
          {[
            { l: "Live Events", v: stats?.liveHackathons ?? 0 },
            { l: "Builders", v: stats?.users ?? 0 },
            { l: "Registrations", v: stats?.totalRegistrations ?? 0 },
            { l: "Shipped Projects", v: stats?.totalProjects ?? 0 },
          ].map((s) => (
            <View key={s.l} style={styles.statCell}>
              <Text style={styles.statVal}>{s.v.toLocaleString("en-IN")}</Text>
              <Text style={styles.statLbl}>{s.l}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => router.push("/(public)/hackathons" as never)}>Explore</Button>
        <Button variant="outline" style={{ flex: 1 }} fullWidth onPress={() => router.push("/(public)/contact" as never)}>Contact</Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading, textAlign: "center" },
  sub: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 },
  card: { padding: 18, gap: 6 },
  cardTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  cardDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  statsCard: { padding: 18, borderRadius: 28, borderWidth: 2, borderColor: COLORS.brand200, gap: 12 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCell: { width: "47%", alignItems: "center", paddingVertical: 6 },
  statVal: { fontFamily: FONTS.stats, fontSize: 22, color: COLORS.brand },
  statLbl: { fontFamily: FONTS.bodySemi, fontSize: 11.5, color: COLORS.textSecondary },
});
