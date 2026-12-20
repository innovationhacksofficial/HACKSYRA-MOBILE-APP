import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { Badge, Card } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function RefundsScreen() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="gray">LEGAL</Badge>
      <Text style={styles.h1}>Refund Policy</Text>
      <Card style={styles.card}>
        <Text style={styles.h2}>1. Ticket Refunds</Text>
        <Text style={styles.p}>Eligible paid ticket refunds are processed via Razorpay back to the original payment method.</Text>
        <Text style={styles.h2}>2. Organizer Decisions</Text>
        <Text style={styles.p}>Event organizers approve cancellations and refunds in accordance with their published hackathon terms.</Text>
        <Text style={styles.h2}>3. Settlement Timeline</Text>
        <Text style={styles.p}>Approved refunds typically settle within 5–7 business days depending on your bank.</Text>
        <Text style={styles.h2}>4. Support</Text>
        <Text style={styles.p}>Contact support@innovationhacks.in with your Order ID for assistance.</Text>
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
