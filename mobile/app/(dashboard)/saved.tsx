import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { collection, deleteDoc, doc, query, where } from "firebase/firestore";
import { Bookmark } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { HackathonCard } from "@/components/HackathonCard";
import { Button, CardSkeleton, EmptyState, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useHackathon } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { COLORS } from "@/theme/tokens";

function SavedItem({ docId, hackathonId }: { docId: string; hackathonId: string }) {
  const { data: h } = useHackathon(hackathonId);
  if (!h) return null;
  return (
    <HackathonCard
      hackathon={h}
      bookmarked
      onToggleBookmark={() => {
        deleteDoc(doc(clientDb(), COLLECTIONS.BOOKMARKS, docId)).catch(() => {});
      }}
    />
  );
}

export default function SavedScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuth();
  const { data: bookmarks, isLoading } = useLiveQuery<{ id: string; hackathonId: string }>(
    ["saved-list", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.BOOKMARKS), where("userId", "==", firebaseUser.uid))
      : null
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Saved Hackathons" />
      {isLoading ? (
        <CardSkeleton />
      ) : (bookmarks ?? []).length === 0 ? (
        <EmptyState
          icon={<Bookmark size={24} color={COLORS.brand} />}
          title="No saved hackathons"
          action={<Button variant="primary" size="sm" onPress={() => router.push("/(public)/hackathons" as never)}>Browse Directory</Button>}
        />
      ) : (
        (bookmarks ?? []).map((b) => <SavedItem key={b.id} docId={b.id} hackathonId={b.hackathonId} />)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
});
