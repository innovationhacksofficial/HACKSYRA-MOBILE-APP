import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { KeyRound, Plus, Users } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, CardSkeleton, CopyButton, EmptyState, Field, Input, PageHeader, SelectPicker, Sheet, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function TeamsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: teams, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["my-teams-list", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.TEAMS), where("memberIds", "array-contains", uid)) : null
  );
  const { data: regs } = useLiveQuery<Record<string, unknown>>(
    ["my-regs-teams", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", uid)) : null
  );
  const { data: invites } = useLiveQuery<Record<string, unknown>>(
    ["my-invites", firebaseUser?.email?.toLowerCase() ?? null],
    firebaseUser?.email && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.TEAM_INVITATIONS), where("inviteeEmail", "==", firebaseUser.email!.toLowerCase()))
      : null
  );

  const [tab, setTab] = useState<"teams" | "invites">("teams");
  const [joinCode, setJoinCode] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteTeamId, setInviteTeamId] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [newTeamHack, setNewTeamHack] = useState("");
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDesc, setNewTeamDesc] = useState("");

  async function joinByCode(codeOverride?: string) {
    const code = (codeOverride ?? joinCode).trim().toUpperCase();
    if (!code) return toast.error("Enter an invite code.");
    try {
      await api("/api/teams/join", { method: "POST", body: { inviteCode: code } });
      setJoinCode("");
      toast.success("Joined team!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function createTeam() {
    if (!newTeamHack || !newTeamName.trim()) return toast.error("Pick a hackathon & enter a team name.");
    try {
      await api("/api/teams/create", {
        method: "POST",
        body: { hackathonId: newTeamHack, name: newTeamName.trim(), description: newTeamDesc.trim() },
      });
      setCreateOpen(false);
      setNewTeamName("");
      setNewTeamDesc("");
      toast.success("Team created!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function sendInvite() {
    if (!inviteTeamId || !inviteEmail.trim()) return;
    try {
      await api(`/api/teams/${inviteTeamId}/invite`, { method: "POST", body: { email: inviteEmail.trim() } });
      setInviteTeamId(null);
      setInviteEmail("");
      toast.success("Invitation sent!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function leaveTeam(teamId: string) {
    try {
      await api(`/api/teams/${teamId}/leave`, { method: "POST" });
      toast.success("Left team.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  const hackOptions = (regs ?? [])
    .filter((r) => r.status !== "cancelled")
    .map((r) => ({ label: String(r.hackathonName || r.hackathonId), value: String(r.hackathonId) }));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="Teams & Teammates"
        actions={
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} color={COLORS.white} />} onPress={() => setCreateOpen(true)}>
            Create Team
          </Button>
        }
      />

      <Card style={styles.card}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Input
              value={joinCode}
              onChangeText={setJoinCode}
              autoCapitalize="characters"
              placeholder="Enter invite code..."
              leftIcon={<KeyRound size={15} color={COLORS.brand} />}
            />
          </View>
          <Button variant="primary" onPress={() => joinByCode()}>Join</Button>
        </View>
      </Card>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "teams", label: "My Teams", badge: (teams ?? []).length },
          { key: "invites", label: "Invitations", badge: (invites ?? []).length },
        ]}
      />

      {tab === "teams" ? (
        isLoading ? (
          <CardSkeleton />
        ) : (teams ?? []).length === 0 ? (
          <EmptyState icon={<Users size={24} color={COLORS.brand} />} title="No teams yet" description="Create a team or enter an invite code above." />
        ) : (
          (teams ?? []).map((t) => {
            const isLead = t.leaderId === uid || t.captainId === uid;
            return (
              <Card key={String(t.id)} style={styles.card}>
                <View style={styles.rowTop}>
                  <Text style={styles.title}>{String(t.name || "Team")}</Text>
                  <Badge tone="blue">{Array.isArray(t.memberIds) ? t.memberIds.length : 1}/{String(t.maxSize || 4)}</Badge>
                </View>
                {isLead ? <Badge tone="amber">Captain</Badge> : null}
                {t.description ? <Text style={styles.desc}>{String(t.description)}</Text> : null}
                <View style={styles.actions}>
                  <Button variant="primary" size="sm" onPress={() => router.push({ pathname: "/(dashboard)/messages", params: { teamId: String(t.id) } } as never)}>
                    Chat
                  </Button>
                  <Button variant="secondary" size="sm" onPress={() => setInviteTeamId(String(t.id))}>Invite</Button>
                  <Button variant="danger" size="sm" onPress={() => leaveTeam(String(t.id))}>Leave</Button>
                </View>
              </Card>
            );
          })
        )
      ) : (invites ?? []).length === 0 ? (
        <EmptyState title="No pending invitations" />
      ) : (
        (invites ?? []).map((inv) => (
          <Card key={String(inv.id)} style={styles.card}>
            <Text style={styles.title}>{String(inv.teamName || "Team Invite")}</Text>
            <View style={styles.rowTop}>
              <Text style={styles.code}>{String(inv.inviteCode || "")}</Text>
              <CopyButton text={String(inv.inviteCode || "")} />
            </View>
            <Button variant="primary" size="sm" onPress={() => joinByCode(String(inv.inviteCode || ""))}>
              Accept &amp; Join
            </Button>
          </Card>
        ))
      )}

      <Sheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Team"
        footer={<Button variant="primary" fullWidth onPress={createTeam}>Create Team</Button>}
      >
        <View style={{ gap: 12 }}>
          <Field label="Hackathon" required>
            <SelectPicker value={newTeamHack} options={hackOptions} onChange={setNewTeamHack} />
          </Field>
          <Field label="Team Name" required><Input value={newTeamName} onChangeText={setNewTeamName} /></Field>
          <Field label="Description"><Textarea value={newTeamDesc} onChangeText={setNewTeamDesc} rows={3} /></Field>
        </View>
      </Sheet>

      <Sheet
        open={Boolean(inviteTeamId)}
        onClose={() => setInviteTeamId(null)}
        title="Invite Teammate"
        footer={<Button variant="primary" fullWidth onPress={sendInvite}>Send Invite</Button>}
      >
        <Field label="Teammate Email" required>
          <Input value={inviteEmail} onChangeText={setInviteEmail} keyboardType="email-address" autoCapitalize="none" />
        </Field>
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  code: { fontFamily: FONTS.monoBold, fontSize: 14, color: COLORS.brand },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
});
