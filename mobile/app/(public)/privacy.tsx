import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { Badge, Card } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function PrivacyScreen() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="gray">LEGAL</Badge>
      <Text style={styles.h1}>Privacy Policy</Text>
      <Card style={styles.card}>
        <Text style={styles.h2}>1. Data We Collect</Text>
        <Text style={styles.p}>Account details, profile information, team memberships, submissions, and payment metadata required to operate HACKSYRA.</Text>
        <Text style={styles.h2}>2. How We Use It</Text>
        <Text style={styles.p}>To power registrations, QR check-in passes, judging, winner announcements, certificates, and security notifications.</Text>
        <Text style={styles.h2}>3. Retention &amp; Export</Text>
        <Text style={styles.p}>You can export your JSON data or delete your account anytime from Participant Settings.</Text>
        <Text style={styles.h2}>4. Contact</Text>
        <Text style={styles.p}>Questions? Email support@innovationhacks.in.</Text>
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
