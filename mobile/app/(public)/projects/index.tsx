import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { collection, limit, query, where } from "firebase/firestore";
import { Code2, Plus, Search } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import type { Project } from "@shared/types";
import { Badge, Button, Card, CardSkeleton, EmptyState, Input, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function ProjectsScreen() {
  const router = useRouter();
  const { firebaseUser, isAdmin } = useAuth();
  const [search, setSearch] = useState("");

  const { data: projects, isLoading } = useLiveQuery<Project>(
    ["projects-dir", firebaseUser?.uid ?? null, isAdmin],
    firebaseUser && firebaseReady()
      ? () =>
          isAdmin
            ? query(collection(clientDb(), COLLECTIONS.PROJECTS), limit(100))
            : query(collection(clientDb(), COLLECTIONS.PROJECTS), where("memberIds", "array-contains", firebaseUser.uid))
      : null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (projects ?? []).filter((p) => {
      if (!q) return true;
      return `${p.title} ${p.tagline || ""} ${p.technologies?.join(" ") || ""}`.toLowerCase().includes(q);
    });
  }, [projects, search]);

  return (
    <View style={styles.root}>
      {/* Fixed search header OUTSIDE FlatList so typing NEVER remounts TextInput or blurs keyboard! */}
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 10 }}>
        <PageHeader
          title="Projects"
          subtitle="Your shipped hackathon builds & demos."
          actions={
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={COLORS.white} />}
              onPress={() => router.push((firebaseUser ? "/(dashboard)/projects" : "/(auth)/login") as never)}
            >
              New Project
            </Button>
          }
        />
        {firebaseUser ? (
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder="Search project title or tech..."
            leftIcon={<Search size={16} color={COLORS.brand} />}
          />
        ) : null}
      </View>

      <FlatList
        data={isLoading ? [] : filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={16}
        windowSize={7}
        scrollEventThrottle={16}
        overScrollMode="never"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, gap: 12, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => router.push(`/(public)/projects/${item.id}` as never)}>
            {item.coverImage ? (
              <Image source={{ uri: item.coverImage }} style={styles.cover} contentFit="cover" />
            ) : null}
            <View style={{ padding: 16, gap: 8 }}>
              <Text style={styles.title}>{item.title}</Text>
              {item.tagline ? <Text style={styles.tagline} numberOfLines={2}>{item.tagline}</Text> : null}
              <View style={styles.chips}>
                {(item.technologies ?? []).slice(0, 4).map((t) => (
                  <Badge key={t} tone="blue">{t}</Badge>
                ))}
              </View>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          !firebaseUser ? (
            <EmptyState
              icon={<Code2 size={24} color={COLORS.brand} />}
              title="Sign in to view your projects"
              action={<Button variant="primary" size="sm" onPress={() => router.push("/(auth)/login" as never)}>Log In</Button>}
            />
          ) : isLoading ? (
            <CardSkeleton />
          ) : (
            <EmptyState icon={<Code2 size={24} color={COLORS.brand} />} title="No projects yet" description="Create your first hackathon build in your dashboard." />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { overflow: "hidden" },
  cover: { width: "100%", aspectRatio: 16 / 9, backgroundColor: COLORS.brand50 },
  title: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  tagline: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
