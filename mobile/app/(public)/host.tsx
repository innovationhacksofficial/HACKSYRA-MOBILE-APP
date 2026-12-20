import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { formatPaise } from "@/lib/format";
import { Badge, Button, Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { usePlatformSettings } from "@/lib/hooks";
import { COLORS, FONTS, GRADIENTS, RADIUS } from "@/theme/tokens";

export default function HostScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { data: settings } = usePlatformSettings();
  const fee = settings?.listingFeeInPaise ?? 0;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <View style={{ alignItems: "center", gap: 8, paddingVertical: 6 }}>
        <Badge tone="blue">FOR ORGANIZERS</Badge>
        <Text style={styles.h1}>Host a Hackathon in Minutes</Text>
        <Text style={styles.sub}>
          {fee > 0 ? `Standard listing fee: ${formatPaise(fee, "INR")}.` : "Zero setup cost."} Everything you need from registration to verified certificates.
        </Text>
        <Button
          variant="primary"
          size="lg"
          onPress={() => router.push((firebaseUser ? "/(organizer)/create" : "/(auth)/signup") as never)}
        >
          Launch Your Event
        </Button>
      </View>

      {[
        { title: "8-Step Guided Wizard", desc: "Basics, rules, location, timezone dates, judges, prizes, starter email & pricing." },
        { title: "Razorpay Ticket Checkout", desc: "Accept paid registrations with transparent 2% fee + ₹3 flat GST." },
        { title: "Native QR Check-In", desc: "Scan participant passes instantly using your phone camera." },
        { title: "Team Formation & Invites", desc: "Invite codes, captaincy transfer, public LFT matching & live chat." },
        { title: "Weighted & Blind Judging", desc: "Custom rubric weights, 5-star scoring & conflict recusal." },
        { title: "Analytics & Certificates", desc: "Live KPIs, winner WhatsApp blasts & verifiable PDF certificates." },
      ].map((f) => (
        <Card key={f.title} style={styles.card}>
          <Text style={styles.cardTitle}>{f.title}</Text>
          <Text style={styles.cardDesc}>{f.desc}</Text>
        </Card>
      ))}

      <LinearGradient colors={[...GRADIENTS.ctaDark]} style={styles.banner}>
        <Text style={styles.bannerTitle}>Ready to go live?</Text>
        <Button variant="secondary" onPress={() => router.push((firebaseUser ? "/(organizer)/create" : "/(auth)/signup") as never)}>
          Open Organizer Wizard
        </Button>
      </LinearGradient>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading, textAlign: "center" },
  sub: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 },
  card: { padding: 16, gap: 5 },
  cardTitle: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  cardDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  banner: { borderRadius: RADIUS.card, padding: 24, alignItems: "center", gap: 12 },
  bannerTitle: { fontFamily: FONTS.displayExtra, fontSize: 20, color: COLORS.white },
});
