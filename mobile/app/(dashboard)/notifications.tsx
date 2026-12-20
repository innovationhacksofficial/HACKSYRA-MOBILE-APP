import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { deleteDoc, doc, updateDoc, writeBatch } from "firebase/firestore";
import { Bell, Check, Trash2 } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { Button, Card, CardSkeleton, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb } from "@/lib/firebase";
import { useNotifications } from "@/lib/hooks";
import { COLORS, FONTS } from "@/theme/tokens";

export default function NotificationsScreen() {
  const { firebaseUser } = useAuth();
  const { data: notifs, isLoading } = useNotifications(firebaseUser?.uid, 100);
  const [tab, setTab] = useState<"all" | "unread">("all");

  const unread = useMemo(() => (notifs ?? []).filter((n) => !n.isRead), [notifs]);
  const list = tab === "unread" ? unread : (notifs ?? []);

  async function markRead(id: string) {
    await updateDoc(doc(clientDb(), COLLECTIONS.NOTIFICATIONS, id), { read: true });
  }

  async function remove(id: string) {
    await deleteDoc(doc(clientDb(), COLLECTIONS.NOTIFICATIONS, id));
  }

  async function markAllRead() {
    if (unread.length === 0) return;
    const batch = writeBatch(clientDb());
    unread.slice(0, 100).forEach((n) => {
      batch.update(doc(clientDb(), COLLECTIONS.NOTIFICATIONS, n.id), { read: true });
    });
    await batch.commit();
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Notifications"
        actions={unread.length > 0 ? <Button variant="secondary" size="sm" onPress={markAllRead}>Mark all read ({unread.length})</Button> : null}
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "all", label: "All", badge: (notifs ?? []).length },
          { key: "unread", label: "Unread", badge: unread.length },
        ]}
      />
      {isLoading ? (
        <CardSkeleton />
      ) : list.length === 0 ? (
        <EmptyState icon={<Bell size={24} color={COLORS.brand} />} title="You're all caught up!" />
      ) : (
        list.map((n) => (
          <Card key={n.id} style={[styles.card, !n.isRead && styles.unread]}>
            <View style={styles.rowTop}>
              <Text style={styles.title}>{n.title || "Update"}</Text>
              <Text style={styles.time}>{formatDate(n.createdAt as never)}</Text>
            </View>
            {n.message ? <Text style={styles.msg}>{n.message}</Text> : null}
            <View style={{ flexDirection: "row", gap: 8 }}>
              {!n.isRead ? <Button variant="secondary" size="sm" leftIcon={<Check size={13} color={COLORS.brand} />} onPress={() => markRead(n.id)}>Read</Button> : null}
              <Button variant="ghost" size="sm" leftIcon={<Trash2 size={13} color={COLORS.red} />} onPress={() => remove(n.id)}>Delete</Button>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 6 },
  unread: { backgroundColor: COLORS.brand50, borderColor: COLORS.brand200 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 13.5, color: COLORS.heading },
  time: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted },
  msg: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary, lineHeight: 18 },
});
