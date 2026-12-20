import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronDown, Search } from "lucide-react-native";
import { HELP_FAQS } from "@shared/lib/content/help-faqs";
import { Badge, Button, Card, Input } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function HelpScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HELP_FAQS.filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="blue">HELP CENTER</Badge>
      <Text style={styles.h1}>FAQs &amp; Support</Text>
      <Input value={query} onChangeText={setQuery} placeholder="Search help articles..." leftIcon={<Search size={16} color={COLORS.brand} />} />
      {items.map((f, i) => {
        const open = openIdx === i;
        return (
          <Card key={f.q} style={styles.faqCard}>
            <Pressable onPress={() => setOpenIdx(open ? null : i)} style={styles.faqHead}>
              <Text style={styles.faqQ}>{f.q}</Text>
              <ChevronDown size={18} color={COLORS.brand} style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }} />
            </Pressable>
            {open ? <Text style={styles.faqA}>{f.a}</Text> : null}
          </Card>
        );
      })}
      <Card style={[styles.faqCard, { backgroundColor: COLORS.brand50, borderColor: COLORS.brand200 }]}>
        <Text style={styles.faqQ}>Still need help?</Text>
        <Button variant="primary" size="sm" onPress={() => router.push("/(public)/contact" as never)}>Contact Support</Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  faqCard: { padding: 16, gap: 8 },
  faqHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  faqQ: { flex: 1, fontFamily: FONTS.display, fontSize: 14.5, color: COLORS.heading },
  faqA: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: COLORS.textSecondary },
});
