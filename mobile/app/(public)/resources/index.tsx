import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { RESOURCE_ARTICLES } from "@shared/lib/content/resources";
import { Badge, Card } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function ResourcesScreen() {
  const router = useRouter();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="blue">PLAYBOOKS &amp; GUIDES</Badge>
      <Text style={styles.h1}>Resources</Text>
      {RESOURCE_ARTICLES.map((a) => (
        <Card key={a.slug} style={styles.card} onPress={() => router.push(`/(public)/resources/${a.slug}` as never)}>
          <Badge tone="aqua">{a.category}</Badge>
          <Text style={styles.title}>{a.title}</Text>
          <Text style={styles.desc} numberOfLines={2}>{a.description}</Text>
          <Text style={styles.meta}>{a.readingTime}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.heading },
  card: { padding: 16, gap: 6 },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  meta: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: COLORS.brand },
});
