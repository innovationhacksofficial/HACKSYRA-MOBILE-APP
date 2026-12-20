import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Badge, Card } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

const ROWS = [
  { cap: "Free to Host & Launch", hs: "Yes", others: "Often restricted" },
  { cap: "Built-in QR Check-In", hs: "Native Camera", others: "Third-party tool" },
  { cap: "INR / Razorpay Payouts", hs: "98% net (2% fee)", others: "High FX / manual" },
  { cap: "Blind Judging & Weights", hs: "Built-in", others: "Limited / paid" },
  { cap: "Verifiable PDF Certs", hs: "Permanent Serial", others: "Manual export" },
  { cap: "Team Chat & Invites", hs: "Real-time", others: "External Discord" },
  { cap: "Mobile App Experience", hs: "Expo Native", others: "Web wrapper" },
];

export default function CompareScreen() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="blue">COMPARE</Badge>
      <Text style={styles.h1}>Why HACKSYRA?</Text>
      <Text style={styles.sub}>Side-by-side comparison vs traditional hackathon platforms.</Text>
      {ROWS.map((r) => (
        <Card key={r.cap} style={styles.card}>
          <Text style={styles.cap}>{r.cap}</Text>
          <View style={styles.row}>
            <View style={styles.hsBox}>
              <Text style={styles.lbl}>HACKSYRA</Text>
              <Text style={styles.hsVal}>{r.hs}</Text>
            </View>
            <View style={styles.otherBox}>
              <Text style={styles.lbl}>OTHERS</Text>
              <Text style={styles.otherVal}>{r.others}</Text>
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  sub: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary },
  card: { padding: 16, gap: 10 },
  cap: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  row: { flexDirection: "row", gap: 8 },
  hsBox: { flex: 1, backgroundColor: COLORS.brand50, padding: 10, borderRadius: 12, gap: 2 },
  otherBox: { flex: 1, backgroundColor: COLORS.surface3, padding: 10, borderRadius: 12, gap: 2 },
  lbl: { fontFamily: FONTS.bodyBold, fontSize: 9.5, color: COLORS.textMuted },
  hsVal: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.brand },
  otherVal: { fontFamily: FONTS.bodySemi, fontSize: 13, color: COLORS.textSecondary },
});
