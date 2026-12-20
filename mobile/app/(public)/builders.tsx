import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, limit, query, where } from "firebase/firestore";
import { Search, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import type { UserProfile } from "@shared/types";
import { Avatar, Badge, Card, CardSkeleton, EmptyState, Input, PageHeader, SwitchRow, Tabs } from "@/components/ui";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function BuildersScreen() {
  const router = useRouter();
  const { data: profiles, isLoading } = useLiveQuery<UserProfile>(
    ["public-builders"],
    firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.USER_PROFILES), where("isPublic", "==", true), limit(120))
      : null
  );

  const [roleFilter, setRoleFilter] = useState<"all" | "student" | "organizer">("all");
  const [search, setSearch] = useState("");
  const [lftOnly, setLftOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (profiles ?? []).filter((p) => {
      if (lftOnly && !p.lookingForTeam) return false;
      if (roleFilter === "organizer" && p.userType !== "organizer") return false;
      if (roleFilter === "student" && p.userType !== "student") return false;
      if (q && !`${p.displayName || ""} ${p.username || ""} ${p.skills?.join(" ") || ""} ${p.college || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [profiles, search, roleFilter, lftOnly]);

  return (
    <View style={styles.root}>
      {/* Fixed search header OUTSIDE FlatList so typing NEVER remounts TextInput or blurs keyboard! */}
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 10 }}>
        <PageHeader title="Builders" subtitle="Discover teammates, engineers, designers & organizers." />
        <Tabs
          value={roleFilter}
          onChange={setRoleFilter}
          items={[
            { key: "all", label: "All", badge: (profiles ?? []).length },
            { key: "student", label: "Students" },
            { key: "organizer", label: "Organizers" },
          ]}
        />
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, skills, college..."
          leftIcon={<Search size={16} color={COLORS.brand} />}
        />
        <SwitchRow label="Looking for team only" value={lftOnly} onValueChange={setLftOnly} />
      </View>

      <FlatList
        data={isLoading ? [] : filtered}
        keyExtractor={(item, idx) => item.uid || item.username || `builder-${idx}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={16}
        windowSize={7}
        scrollEventThrottle={16}
        overScrollMode="never"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, gap: 12, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <Card
            style={styles.card}
            onPress={item.username ? () => router.push(`/(public)/u/${item.username}` as never) : undefined}
          >
            <View style={styles.top}>
              <Avatar name={item.displayName || item.username || "B"} src={item.photoURL} size="lg" />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.name} numberOfLines={1}>{item.displayName || item.username}</Text>
                <Text style={styles.handle}>@{item.username}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 2 }}>
                  {item.userType ? <Badge tone="blue">{item.userType}</Badge> : null}
                  {item.lookingForTeam ? <Badge tone="green">LFT</Badge> : null}
                </View>
              </View>
            </View>
            {item.bio ? <Text style={styles.bio} numberOfLines={2}>{item.bio}</Text> : null}
            {(item.skills ?? []).length > 0 ? (
              <View style={styles.chips}>
                {(item.skills ?? []).slice(0, 4).map((s) => (
                  <View key={s} style={styles.chip}>
                    <Text style={styles.chipText}>{s}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {item.college || item.country ? (
              <Text style={styles.footer} numberOfLines={1}>
                {[item.college, item.country].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
          </Card>
        )}
        ListEmptyComponent={
          isLoading ? <CardSkeleton label="Loading builders..." /> : <EmptyState icon={<Users size={24} color={COLORS.brand} />} title="No builders found" />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontFamily: FONTS.display, fontSize: 15.5, color: COLORS.heading },
  handle: { fontFamily: FONTS.mono, fontSize: 11.5, color: COLORS.textMuted },
  bio: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface3, borderWidth: 1, borderColor: COLORS.border },
  chipText: { fontFamily: FONTS.bodySemi, fontSize: 11, color: COLORS.slate700 },
  footer: { fontFamily: FONTS.bodySemi, fontSize: 11.5, color: COLORS.textMuted },
});
