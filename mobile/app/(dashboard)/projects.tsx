import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { collection, deleteDoc, doc, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { Code2, Plus, Upload } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import type { Project } from "@shared/types";
import { Badge, Button, Card, CardSkeleton, EmptyState, Field, Input, PageHeader, Sheet, StatusBadge, Textarea } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { uploadMobileFile } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function MyProjectsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;

  const { data: projects, isLoading } = useLiveQuery<Project>(
    ["dash-projects", uid ?? null],
    uid && firebaseReady() ? () => query(collection(clientDb(), COLLECTIONS.PROJECTS), where("memberIds", "array-contains", uid)) : null
  );

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [techs, setTechs] = useState("");
  const [repo, setRepo] = useState("");
  const [live, setLive] = useState("");
  const [video, setVideo] = useState("");
  const [cover, setCover] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  function startNew() {
    setEditId(null);
    setTitle("");
    setTagline("");
    setDescription("");
    setTechs("");
    setRepo("");
    setLive("");
    setVideo("");
    setCover("");
    setOpen(true);
  }

  function startEdit(p: Project) {
    setEditId(p.id);
    setTitle(p.title || "");
    setTagline(p.tagline || "");
    setDescription(p.description || "");
    setTechs((p.technologies ?? []).join(", "));
    setRepo((p as unknown as Record<string, string>).githubUrl || (p as unknown as Record<string, string>).repoUrl || "");
    setLive(p.liveUrl || "");
    setVideo(p.demoVideoUrl || (p as unknown as Record<string, string>).videoUrl || "");
    setCover(p.coverImage || "");
    setOpen(true);
  }

  async function pickCover() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const asset = res.assets[0];
      const uploaded = await uploadMobileFile(
        { uri: asset.uri, name: asset.fileName || "cover.jpg", type: asset.mimeType || "image/jpeg" },
        `projects/${uid}`
      );
      setCover(uploaded.url);
      toast.success("Cover uploaded!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function saveProject() {
    if (!uid || !title.trim()) return toast.error("Project title is required.");
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        technologies: techs.split(",").map((s) => s.trim()).filter(Boolean),
        githubUrl: repo.trim(),
        liveUrl: live.trim(),
        videoUrl: video.trim(),
        coverImage: cover.trim(),
        updatedAt: serverTimestamp(),
      };
      if (editId) {
        await updateDoc(doc(clientDb(), COLLECTIONS.PROJECTS, editId), payload);
      } else {
        const newId = `proj_${Date.now().toString(36)}`;
        await setDoc(doc(clientDb(), COLLECTIONS.PROJECTS, newId), {
          ...payload,
          ownerId: uid,
          memberIds: [uid],
          likesCount: 0,
          viewsCount: 0,
          bookmarksCount: 0,
          linkedHackathons: [],
          status: "published",
          createdAt: serverTimestamp(),
        });
      }
      setOpen(false);
      toast.success(editId ? "Project updated!" : "Project created!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function removeProject(id: string) {
    try {
      await deleteDoc(doc(clientDb(), COLLECTIONS.PROJECTS, id));
      toast.success("Project deleted.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <PageHeader
        title="My Projects"
        actions={<Button variant="primary" size="sm" leftIcon={<Plus size={14} color={COLORS.white} />} onPress={startNew}>New Project</Button>}
      />
      {isLoading ? (
        <CardSkeleton />
      ) : (projects ?? []).length === 0 ? (
        <EmptyState icon={<Code2 size={24} color={COLORS.brand} />} title="No projects yet" action={<Button variant="primary" size="sm" onPress={startNew}>Create First Project</Button>} />
      ) : (
        (projects ?? []).map((p) => (
          <Card key={p.id} style={styles.card}>
            {p.coverImage ? <Image source={{ uri: p.coverImage }} style={styles.cover} contentFit="cover" /> : null}
            <View style={styles.body}>
              <View style={styles.rowTop}>
                <Text style={styles.title}>{p.title}</Text>
                <StatusBadge status={p.status || "published"} />
              </View>
              {p.tagline ? <Text style={styles.desc} numberOfLines={2}>{p.tagline}</Text> : null}
              <View style={styles.chips}>
                {(p.technologies ?? []).slice(0, 4).map((t) => <Badge key={t} tone="blue">{t}</Badge>)}
              </View>
              <View style={styles.actions}>
                <Button variant="secondary" size="sm" onPress={() => startEdit(p)}>Edit</Button>
                <Button variant="primary" size="sm" onPress={() => router.push({ pathname: "/(dashboard)/submissions", params: { projectId: p.id } } as never)}>Submit</Button>
                <Button variant="danger" size="sm" onPress={() => removeProject(p.id)}>Delete</Button>
              </View>
            </View>
          </Card>
        ))
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={editId ? "Edit Project" : "New Project"}
        footer={<Button variant="primary" fullWidth loading={saving} onPress={saveProject}>Save Project</Button>}
      >
        <View style={{ gap: 12 }}>
          <Field label="Title" required><Input value={title} onChangeText={setTitle} /></Field>
          <Field label="Tagline"><Input value={tagline} onChangeText={setTagline} /></Field>
          <Field label="Cover Image">
            <Button variant="secondary" size="sm" loading={uploading} leftIcon={<Upload size={14} color={COLORS.brand} />} onPress={pickCover}>
              {cover ? "Replace Cover" : "Upload Cover"}
            </Button>
          </Field>
          <Field label="Description (Markdown)"><Textarea value={description} onChangeText={setDescription} rows={4} /></Field>
          <Field label="Technologies (comma separated)"><Input value={techs} onChangeText={setTechs} /></Field>
          <Field label="GitHub URL"><Input value={repo} onChangeText={setRepo} autoCapitalize="none" /></Field>
          <Field label="Live Demo URL"><Input value={live} onChangeText={setLive} autoCapitalize="none" /></Field>
          <Field label="Video URL"><Input value={video} onChangeText={setVideo} autoCapitalize="none" /></Field>
        </View>
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { overflow: "hidden" },
  cover: { width: "100%", aspectRatio: 16 / 9, backgroundColor: COLORS.brand50 },
  body: { padding: 16, gap: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
});
