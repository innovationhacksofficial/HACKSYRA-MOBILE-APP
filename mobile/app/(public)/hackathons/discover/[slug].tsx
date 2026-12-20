import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { DISCOVERY_HUBS } from "@shared/lib/content/discovery-hubs";
import { HackathonCard } from "@/components/HackathonCard";
import { Badge, Button, CardSkeleton, EmptyState } from "@/components/ui";
import { useListedHackathons } from "@/lib/hooks";
import { COLORS, FONTS } from "@/theme/tokens";

export default function DiscoveryHubScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { data: hackathons, isLoading } = useListedHackathons({ limit: 80 });
  const hub = DISCOVERY_HUBS.find((h) => h.slug === slug);

  if (!hub) {
    return (
      <View style={styles.root}>
        <EmptyState
          title="Collection not found"
          action={<Button variant="primary" size="sm" onPress={() => router.replace("/(public)/hackathons" as never)}>Browse All</Button>}
        />
      </View>
    );
  }

  const matched = (hackathons ?? []).filter((h) => hub.match(h));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <Badge tone="blue">DISCOVERY HUB</Badge>
      <Text style={styles.title}>{hub.title}</Text>
      <Text style={styles.sub}>{hub.description}</Text>

      {isLoading ? (
        <CardSkeleton />
      ) : matched.length === 0 ? (
        <EmptyState title="No matching events right now" />
      ) : (
        matched.map((h) => <HackathonCard key={h.id} hackathon={h} />)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  title: { fontFamily: FONTS.displayExtra, fontSize: 24, color: COLORS.heading },
  sub: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.textSecondary, lineHeight: 20 },
});
