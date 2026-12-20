import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { Download, Trash2, Upload } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Avatar, Button, Card, ConfirmDialog, Field, Input, PageHeader, SwitchRow, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { exportTextFile, uploadMobileFile } from "@/lib/files";
import { clientAuth, clientDb } from "@/lib/firebase";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function SettingsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser, user, signOut } = useAuth();
  const uid = firebaseUser?.uid;

  const [name, setName] = useState(user?.displayName || firebaseUser?.displayName || "");
  const [photoURL, setPhotoURL] = useState(user?.photoURL || firebaseUser?.photoURL || "");
  const [skills, setSkills] = useState((user?.skills ?? []).join(", "));
  const [college, setCollege] = useState(user?.college || "");
  const [city, setCity] = useState((user as unknown as Record<string, string> | null)?.city || "");
  const [country, setCountry] = useState(user?.country || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [lft, setLft] = useState(Boolean(user?.lookingForTeam));
  const [isPublic, setIsPublic] = useState((user as unknown as Record<string, boolean> | null)?.isPublic !== false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function pickAvatar() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75 });
    if (res.canceled || !res.assets[0] || !uid) return;
    setUploading(true);
    try {
      const a = res.assets[0];
      const up = await uploadMobileFile(
        { uri: a.uri, name: a.fileName || "avatar.jpg", type: a.mimeType || "image/jpeg" },
        `users/${uid}`
      );
      setPhotoURL(up.url);
      toast.success("Photo uploaded — tap Save Changes.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile() {
    if (!uid) return;
    setSaving(true);
    try {
      const payload = {
        displayName: name.trim(),
        photoURL: photoURL.trim(),
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
        college: college.trim(),
        city: city.trim(),
        country: country.trim(),
        bio: bio.trim(),
        lookingForTeam: lft,
        isPublic,
        updatedAt: serverTimestamp(),
      };
      const db = clientDb();
      await Promise.all([
        updateDoc(doc(db, COLLECTIONS.USERS, uid), payload),
        updateDoc(doc(db, COLLECTIONS.USER_PROFILES, uid), payload),
      ]);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function exportMyData() {
    try {
      const data = await api<unknown>("/api/users/me/export");
      await exportTextFile("hacksyra-my-data.json", JSON.stringify(data, null, 2), "application/json");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function confirmDelete() {
    try {
      await api("/api/users/me", { method: "DELETE" });
      await signOut();
      router.replace("/(public)" as never);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 36 }}>
      <PageHeader title="Profile & Settings" />
      <Card style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Avatar name={name || "B"} src={photoURL} size="xl" />
          <View style={{ gap: 6 }}>
            <Text style={styles.handle}>{user?.username ? `@${user.username}` : firebaseUser?.email}</Text>
            <Button variant="secondary" size="sm" loading={uploading} leftIcon={<Upload size={14} color={COLORS.brand} />} onPress={pickAvatar}>
              Upload Photo
            </Button>
          </View>
        </View>
        <Field label="Display Name"><Input value={name} onChangeText={setName} /></Field>
        <Field label="Skills (comma separated)"><Input value={skills} onChangeText={setSkills} /></Field>
        <Field label="College / Organization"><Input value={college} onChangeText={setCollege} /></Field>
        <Field label="City"><Input value={city} onChangeText={setCity} /></Field>
        <Field label="Country"><Input value={country} onChangeText={setCountry} /></Field>
        <Field label="Bio"><Textarea value={bio} onChangeText={setBio} rows={3} /></Field>
        <SwitchRow label="Looking for team" value={lft} onValueChange={setLft} />
        <SwitchRow label="Public builder profile" value={isPublic} onValueChange={setIsPublic} />
        <Button variant="primary" fullWidth loading={saving} onPress={saveProfile}>Save Changes</Button>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.secTitle}>Security &amp; Data</Text>
        <Button
          variant="secondary"
          fullWidth
          onPress={async () => {
            if (!firebaseUser?.email) return;
            await sendPasswordResetEmail(clientAuth(), firebaseUser.email);
            toast.success("Password reset email sent.");
          }}
        >
          Send Password Reset Email
        </Button>
        <Button variant="secondary" fullWidth leftIcon={<Download size={14} color={COLORS.brand} />} onPress={exportMyData}>
          Download My Data (JSON)
        </Button>
        <Button variant="danger" fullWidth leftIcon={<Trash2 size={14} color={COLORS.white} />} onPress={() => setDeleteOpen(true)}>
          Delete Account
        </Button>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        danger
        title="Delete Account?"
        description="This permanently deletes your HACKSYRA account and cannot be undone."
        confirmLabel="Delete Forever"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 12 },
  handle: { fontFamily: FONTS.mono, fontSize: 12.5, color: COLORS.brand },
  secTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
});
