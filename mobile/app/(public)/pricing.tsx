import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { formatPaise } from "@/lib/format";
import { Badge, Button, Card } from "@/components/ui";
import { usePlatformSettings } from "@/lib/hooks";
import { COLORS, FONTS } from "@/theme/tokens";

export default function PricingScreen() {
  const router = useRouter();
  const { data: settings } = usePlatformSettings();
  const fee = settings?.listingFeeInPaise ?? 0;

  const tiers = [
    {
      name: "Participant Pass",
      price: "₹0",
      highlight: false,
      features: ["Browse all hackathons", "Form teams & chat live", "Submit projects", "Verified certificates"],
      cta: "Explore Events",
      href: "/(public)/hackathons",
    },
    {
      name: "Standard Event Listing",
      price: fee > 0 ? formatPaise(fee, "INR") : "₹0",
      highlight: true,
      features: ["8-step wizard & public page", "Native QR check-in scanner", "Blind judging & rubrics", "98% net ticket payout (2% fee + ₹3 GST)"],
      cta: "Host a Hackathon",
      href: "/(organizer)/create",
    },
    {
      name: "University & Enterprise",
      price: "Custom",
      highlight: false,
      features: ["Dedicated onboarding", "Custom branding & domains", "Multi-campus coordination", "Priority support"],
      cta: "Contact Sales",
      href: "/(public)/contact",
    },
  ];

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <View style={{ alignItems: "center", gap: 6, paddingVertical: 6 }}>
        <Badge tone="blue">PRICING</Badge>
        <Text style={styles.h1}>Simple &amp; Transparent</Text>
      </View>
      {tiers.map((t) => (
        <Card key={t.name} strong={t.highlight} style={styles.card}>
          {t.highlight ? <Badge tone="blue">MOST POPULAR</Badge> : null}
          <Text style={styles.tierName}>{t.name}</Text>
          <Text style={styles.price}>{t.price}</Text>
          <View style={{ gap: 6 }}>
            {t.features.map((f) => (
              <View key={f} style={styles.featRow}>
                <Check size={15} color={COLORS.emerald} />
                <Text style={styles.featText}>{f}</Text>
              </View>
            ))}
          </View>
          <Button variant={t.highlight ? "primary" : "secondary"} fullWidth onPress={() => router.push(t.href as never)}>
            {t.cta}
          </Button>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  card: { padding: 20, gap: 12 },
  tierName: { fontFamily: FONTS.display, fontSize: 17, color: COLORS.heading },
  price: { fontFamily: FONTS.stats, fontSize: 30, color: COLORS.brand },
  featRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featText: { fontFamily: FONTS.bodyMedium, fontSize: 13.5, color: COLORS.slate700, flex: 1 },
});
