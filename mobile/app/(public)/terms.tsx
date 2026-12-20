import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { Badge, Card } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function TermsScreen() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="gray">LEGAL</Badge>
      <Text style={styles.h1}>Terms of Service</Text>
      <Card style={styles.card}>
        <Text style={styles.h2}>1. Platform Usage</Text>
        <Text style={styles.p}>HACKSYRA is operated by Innovation Hacks Global Ecosystem Private Limited. Users must provide accurate account details.</Text>
        <Text style={styles.h2}>2. Original Work</Text>
        <Text style={styles.p}>Hackathon submissions must comply with each event&apos;s rules and intellectual property guidelines.</Text>
        <Text style={styles.h2}>3. Fair Judging &amp; Conduct</Text>
        <Text style={styles.p}>Harassment, plagiarism, or abuse may result in removal or account suspension.</Text>
        <Text style={styles.h2}>4. Contact</Text>
        <Text style={styles.p}>Reach us at support@innovationhacks.in.</Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  card: { padding: 18, gap: 10 },
  h2: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  p: { fontFamily: FONTS.body, fontSize: 13.5, lineHeight: 20, color: COLORS.slate700 },
});
