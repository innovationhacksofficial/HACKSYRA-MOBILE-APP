import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { Search } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Avatar, Badge, Button, Card, CardSkeleton, Input, PageHeader, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function AdminUsersScreen() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "participant" | "organizer" | "admin">("all");
  const { data: users, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["admin-users"],
    firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.USERS), orderBy("createdAt", "desc"), limit(150)) : null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (tab !== "all" && !String(u.role || "participant").includes(tab)) return false;
      if (q && !`${u.displayName || ""} ${u.email || ""} ${u.username || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, search, tab]);

  async function toggleBan(uid: string, banned: boolean) {
    try {
      await api(`/api/admin/users/${uid}/ban`, { method: "POST", body: { banned: !banned, reason: "Admin action" } });
      toast.success(banned ? "User unbanned" : "User banned");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader title="Users & Students" />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "all", label: "All", badge: (users ?? []).length },
          { key: "participant", label: "Students" },
          { key: "organizer", label: "Organizers" },
          { key: "admin", label: "Admins" },
        ]}
      />
      <Input value={search} onChangeText={setSearch} placeholder="Search email, name or @handle..." leftIcon={<Search size={16} color={COLORS.brand} />} />
      {isLoading ? (
        <CardSkeleton />
      ) : (
        filtered.map((u) => {
          const banned = Boolean(u.banned);
          return (
            <Card key={String(u.id)} style={styles.card}>
              <View style={styles.row}>
                <Avatar name={String(u.displayName || u.email || "U")} src={u.photoURL as string | undefined} size="md" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name} numberOfLines={1}>{String(u.displayName || u.username || "User")}</Text>
                  <Text style={styles.meta} numberOfLines={1}>{String(u.email || "")}</Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 2 }}>
                    <Badge tone="blue">{String(u.role || "participant")}</Badge>
                    <Badge tone={banned ? "red" : "green"}>{banned ? "Banned" : "Active"}</Badge>
                  </View>
                </View>
                <Button variant={banned ? "secondary" : "danger"} size="sm" onPress={() => toggleBan(String(u.id), banned)}>
                  {banned ? "Unban" : "Ban"}
                </Button>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontFamily: FONTS.display, fontSize: 14.5, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
});
