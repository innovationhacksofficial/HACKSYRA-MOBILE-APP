import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { RESOURCE_ARTICLES } from "@shared/lib/content/resources";
import { Badge, Card, EmptyState } from "@/components/ui";
import { COLORS, FONTS } from "@/theme/tokens";

export default function ResourceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const article = RESOURCE_ARTICLES.find((a) => a.slug === slug);
  if (!article) return <View style={styles.pad}><EmptyState title="Guide not found" /></View>;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Badge tone="aqua">{article.category}</Badge>
      <Text style={styles.h1}>{article.title}</Text>
      <Text style={styles.meta}>{article.readingTime}</Text>
      <Card style={styles.card}>
        <Text style={styles.p}>{article.description}</Text>
        {(article.sections ?? []).map((sec, idx) => (
          <View key={idx} style={{ gap: 6 }}>
            <Text style={styles.h2}>{sec.heading}</Text>
            {(sec.paragraphs ?? []).map((p, pi) => (
              <Text key={pi} style={styles.p}>{p}</Text>
            ))}
            {(sec.bullets ?? []).map((b, bi) => (
              <Text key={bi} style={styles.p}>• {b}</Text>
            ))}
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  h1: { fontFamily: FONTS.displayExtra, fontSize: 23, color: COLORS.heading },
  h2: { fontFamily: FONTS.display, fontSize: 16.5, color: COLORS.heading, marginTop: 6 },
  meta: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.brand },
  card: { padding: 18, gap: 12 },
  p: { fontFamily: FONTS.body, fontSize: 13.5, lineHeight: 21, color: COLORS.slate700 },
});
