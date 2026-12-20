import React, { useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { addDoc, collection, limit, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { MessageSquare, Send } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { Badge, Card, EmptyState, Input } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function MessagesScreen() {
  const params = useLocalSearchParams<{ teamId?: string }>();
  const { firebaseUser, user } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: teams } = useLiveQuery<Record<string, unknown>>(
    ["msg-teams", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.TEAMS), where("memberIds", "array-contains", uid)) : null
  );

  const [selectedTeamId, setSelectedTeamId] = useState(params.teamId || "");
  const activeTeamId = selectedTeamId || (teams?.[0]?.id ? String(teams[0].id) : "");

  const { data: messages } = useLiveQuery<Record<string, unknown>>(
    ["team-msgs", activeTeamId || null],
    activeTeamId && firebaseReady()
      ? () =>
          query(
            collection(clientDb(), COLLECTIONS.TEAMS, activeTeamId, "messages"),
            orderBy("createdAt", "desc"),
            limit(100)
          )
      : null
  );

  const [draft, setDraft] = useState("");
  const activeTeam = useMemo(() => (teams ?? []).find((t) => String(t.id) === activeTeamId), [teams, activeTeamId]);

  async function send() {
    const text = draft.trim();
    if (!text || !activeTeamId || !uid) return;
    setDraft("");
    try {
      await addDoc(collection(clientDb(), COLLECTIONS.TEAMS, activeTeamId, "messages"), {
        text: text.slice(0, 4000),
        senderId: uid,
        senderName: user?.displayName || firebaseUser?.displayName || "Builder",
        createdAt: serverTimestamp(),
      });
    } catch {
      setDraft(text);
    }
  }

  if ((teams ?? []).length === 0) {
    return (
      <View style={styles.pad}>
        <EmptyState icon={<MessageSquare size={24} color={COLORS.brand} />} title="No team chats yet" description="Join or create a team to chat in real time." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      {/* Horizontal channel switcher */}
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} horizontal showsHorizontalScrollIndicator={false} style={styles.channelBar} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, alignItems: "center" }}>
        {(teams ?? []).map((t) => {
          const active = String(t.id) === activeTeamId;
          return (
            <Pressable key={String(t.id)} onPress={() => setSelectedTeamId(String(t.id))} style={[styles.chPill, active && styles.chPillActive]}>
              <Text style={[styles.chText, active && { color: COLORS.brand }]}>{String(t.name || "Team")}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Card style={styles.chatCard}>
        <View style={styles.chatHead}>
          <Text style={styles.chatTitle}>{String(activeTeam?.name || "Team Chat")}</Text>
          <Badge tone="green" dot>Live</Badge>
        </View>

        <FlatList
          inverted
          data={messages ?? []}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={16}
          maxToRenderPerBatch={12}
          updateCellsBatchingPeriod={16}
          windowSize={7}
          scrollEventThrottle={16}
          contentContainerStyle={{ padding: 12, gap: 8 }}
          renderItem={({ item }) => {
            const mine = item.senderId === uid;
            return (
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                {!mine ? <Text style={styles.sender}>{String(item.senderName || "Teammate")}</Text> : null}
                <Text style={[styles.msgText, mine && { color: COLORS.white }]}>{String(item.text || "")}</Text>
              </View>
            );
          }}
        />

        <View style={styles.composer}>
          <View style={{ flex: 1 }}>
            <Input value={draft} onChangeText={setDraft} placeholder="Message your team..." onSubmitEditing={send} />
          </View>
          <Pressable onPress={send} style={styles.sendBtn}>
            <Send size={18} color={COLORS.white} />
          </Pressable>
        </View>
      </Card>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp, padding: 12, gap: 10 },
  pad: { flex: 1, backgroundColor: COLORS.bgApp, padding: 16 },
  channelBar: { maxHeight: 46, flexGrow: 0 },
  chPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADIUS.pill, backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.border },
  chPillActive: { backgroundColor: COLORS.brand50, borderColor: COLORS.brand },
  chText: { fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.slate700 },
  chatCard: { flex: 1 },
  chatHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.bgApp },
  chatTitle: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  bubble: { maxWidth: "82%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, gap: 2 },
  bubbleMine: { alignSelf: "flex-end", backgroundColor: COLORS.brand, borderBottomRightRadius: 4 },
  bubbleOther: { alignSelf: "flex-start", backgroundColor: COLORS.surface3, borderBottomLeftRadius: 4 },
  sender: { fontFamily: FONTS.bodyBold, fontSize: 10.5, color: COLORS.brand },
  msgText: { fontFamily: FONTS.body, fontSize: 13.5, color: COLORS.text, lineHeight: 19 },
  composer: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.white },
  sendBtn: { width: 44, height: 44, borderRadius: 99, backgroundColor: COLORS.brand, alignItems: "center", justifyContent: "center" },
});
