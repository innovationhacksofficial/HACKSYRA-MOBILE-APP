import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { CheckCircle2, Upload } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { slugify } from "@shared/lib/domain/slug";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, CardSkeleton, Field, Input, PageHeader, SelectPicker, SwitchRow, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { uploadMobileFile } from "@/lib/files";
import { clientDb } from "@/lib/firebase";
import { useHackathon } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Mobile 8-Step Hackathon Creation/Edit Wizard matching WizardShell.tsx + Step1To4 + Step5To9.
 */
export default function OrganizerCreateWizardScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser } = useAuth();

  const [draftId, setDraftId] = useState<string | null>(params.id || null);
  const [step, setStep] = useState<"1" | "2" | "3" | "4" | "5" | "6" | "7" | "8">("1");
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState<null | "regClose" | "subClose">(null);

  const { data: draft, isLoading } = useHackathon(draftId);

  // Local editable fields hydrated from draft
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [category, setCategory] = useState("ai");
  const [mode, setMode] = useState("online");
  const [coverImage, setCoverImage] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [contactEmail, setContactEmail] = useState(firebaseUser?.email || "");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("IN");
  const [venueName, setVenueName] = useState("");
  const [regCloseDate, setRegCloseDate] = useState<Date>(new Date(Date.now() + 7 * 86_400_000));
  const [subCloseDate, setSubCloseDate] = useState<Date>(new Date(Date.now() + 14 * 86_400_000));
  const [blindJudging, setBlindJudging] = useState(false);
  const [hasPublicVoting, setHasPublicVoting] = useState(false);
  const [hasCerts, setHasCerts] = useState(true);
  const [prizePool, setPrizePool] = useState("50000");
  const [starterEnabled, setStarterEnabled] = useState(true);
  const [starterSubject, setStarterSubject] = useState("Welcome to {{Hackathon Name}}!");
  const [isFree, setIsFree] = useState(true);
  const [entryFee, setEntryFee] = useState("0");

  useEffect(() => {
    if (!draftId) {
      api<{ id: string }>("/api/hackathons/draft", { method: "POST", body: {} })
        .then((res) => setDraftId(res.id))
        .catch((err) => toast.error(friendlyErrorMessage(err, "Could not initialize draft.")));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  useEffect(() => {
    if (!draft) return;
    if (draft.name) setName(draft.name);
    if (draft.slug) setSlug(draft.slug);
    if (draft.tagline) setTagline(draft.tagline);
    if (draft.category) setCategory(draft.category);
    if (draft.mode) setMode(draft.mode);
    if (draft.coverImage) setCoverImage(draft.coverImage);
    if (draft.summary) setSummary(draft.summary);
    if (draft.description) setDescription(draft.description);
    if (draft.rules) setRules(draft.rules);
    if (draft.contactEmail) setContactEmail(draft.contactEmail);
    if (draft.whatsappUrl) setWhatsappLink(draft.whatsappUrl);
    if (draft.city) setCity(draft.city);
    if (draft.country) setCountry(draft.country);
    if (draft.venueName) setVenueName(draft.venueName);
    if (draft.isBlindJudging !== undefined) setBlindJudging(Boolean(draft.isBlindJudging));
    if (draft.hasPublicVoting !== undefined) setHasPublicVoting(Boolean(draft.hasPublicVoting));
    if (draft.hasParticipationCertificates !== undefined) setHasCerts(Boolean(draft.hasParticipationCertificates));
    if (draft.starterKitEmail?.enabled !== undefined) setStarterEnabled(Boolean(draft.starterKitEmail.enabled));
    if (draft.starterKitEmail?.subject) setStarterSubject(draft.starterKitEmail.subject);
    if (draft.isFree !== undefined) setIsFree(Boolean(draft.isFree));
    if (draft.lowestTicketPriceInPaise) setEntryFee(String(draft.lowestTicketPriceInPaise / 100));
    if (draft.totalPrizeInPaise) setPrizePool(String(draft.totalPrizeInPaise / 100));
  }, [draft]);

  async function saveDraft() {
    if (!draftId) {
      toast.error("Draft is still initializing. Please try again.");
      return false;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || slugify(name.trim()),
        tagline: tagline.trim(),
        category,
        mode,
        coverImage: coverImage.trim(),
        summary: summary.trim(),
        description: description.trim(),
        rules: rules.trim(),
        contactEmail: contactEmail.trim(),
        whatsappUrl: whatsappLink.trim(),
        city: city.trim(),
        country: country.trim(),
        venueName: venueName.trim(),
        registrationCloseDate: regCloseDate,
        submissionCloseDate: subCloseDate,
        startDate: regCloseDate,
        endDate: subCloseDate,
        isBlindJudging: blindJudging,
        hasPublicVoting,
        hasParticipationCertificates: hasCerts,
        totalPrizeInPaise: Math.max(0, Number(prizePool || 0) * 100),
        starterKitEmail: { enabled: starterEnabled, subject: starterSubject.trim() },
        isFree,
        lowestTicketPriceInPaise: isFree ? 0 : Math.max(0, Number(entryFee || 0) * 100),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(clientDb(), COLLECTIONS.HACKATHONS, draftId), payload);
      toast.success("Draft saved");
      return true;
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function publishEvent() {
    if (!name.trim()) return toast.error("Hackathon Name is required (Step 1).");
    if (!contactEmail.trim()) return toast.error("Contact Email is required (Step 2).");
    if (!whatsappLink.trim()) return toast.error("WhatsApp Community Link is required (Step 2).");
    if (!draftId) return toast.error("Draft is not ready yet.");
    setPublishing(true);
    try {
      const ok = await saveDraft();
      if (!ok) return;
      await api(`/api/hackathons/${draftId}/submit`, { method: "POST" });
      toast.success("Hackathon submitted!");
      router.replace("/(organizer)/events" as never);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  }

  async function pickCover() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (res.canceled || !res.assets[0] || !draftId) return;
    setUploading(true);
    try {
      const a = res.assets[0];
      const up = await uploadMobileFile(
        { uri: a.uri, name: a.fileName || "cover.jpg", type: a.mimeType || "image/jpeg" },
        `hackathons/${draftId}`
      );
      setCoverImage(up.url);
      toast.success("Cover uploaded!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  if (isLoading && !draft) return <View style={{ padding: 16 }}><CardSkeleton label="Loading wizard..." /></View>;

  const stepNum = Number(step);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
      <PageHeader
        title={name || "Create Hackathon"}
        badge={<Badge tone="blue">Step {step}/8</Badge>}
      />

      <Tabs
        value={step}
        onChange={setStep}
        items={[
          { key: "1", label: "1. Basics" },
          { key: "2", label: "2. Details" },
          { key: "3", label: "3. Location" },
          { key: "4", label: "4. Dates" },
          { key: "5", label: "5. Judging" },
          { key: "6", label: "6. Prizes" },
          { key: "7", label: "7. Email" },
          { key: "8", label: "8. Publish" },
        ]}
      />

      <Card style={styles.card}>
        {step === "1" ? (
          <>
            <Field label="Hackathon Name" required><Input value={name} onChangeText={(v) => { setName(v); if (!slug) setSlug(slugify(v)); }} placeholder="AI Buildathon 2026" /></Field>
            <Field label="Public URL Slug"><Input value={slug} onChangeText={setSlug} autoCapitalize="none" /></Field>
            <Field label="Tagline"><Input value={tagline} onChangeText={setTagline} maxLength={160} /></Field>
            <Field label="Category">
              <SelectPicker
                value={category}
                onChange={setCategory}
                options={[
                  { label: "AI / ML", value: "ai" },
                  { label: "Web & Mobile", value: "web" },
                  { label: "Web3 / Blockchain", value: "web3" },
                  { label: "Open Innovation", value: "open" },
                  { label: "Climate & Impact", value: "climate" },
                ]}
              />
            </Field>
            <Field label="Cover Image (16:9)">
              <Button variant="secondary" size="sm" loading={uploading} leftIcon={<Upload size={14} color={COLORS.brand} />} onPress={pickCover}>
                {coverImage ? "Replace Cover" : "Upload Cover"}
              </Button>
            </Field>
          </>
        ) : null}

        {step === "2" ? (
          <>
            <Field label="Executive Summary"><Textarea value={summary} onChangeText={setSummary} rows={3} /></Field>
            <Field label="Full Description (Markdown)"><Textarea value={description} onChangeText={setDescription} rows={5} /></Field>
            <Field label="Rules"><Textarea value={rules} onChangeText={setRules} rows={4} /></Field>
            <Field label="Contact Email" required><Input value={contactEmail} onChangeText={setContactEmail} keyboardType="email-address" autoCapitalize="none" /></Field>
            <Field label="WhatsApp Community Link" required><Input value={whatsappLink} onChangeText={setWhatsappLink} autoCapitalize="none" placeholder="https://chat.whatsapp.com/..." /></Field>
          </>
        ) : null}

        {step === "3" ? (
          <>
            <Field label="Mode">
              <SelectPicker
                value={mode}
                onChange={setMode}
                options={[
                  { label: "Online", value: "online" },
                  { label: "Offline / In-Person", value: "offline" },
                  { label: "Hybrid", value: "hybrid" },
                ]}
              />
            </Field>
            {mode !== "online" ? (
              <>
                <Field label="Country"><Input value={country} onChangeText={setCountry} /></Field>
                <Field label="City"><Input value={city} onChangeText={setCity} /></Field>
                <Field label="Venue Name"><Input value={venueName} onChangeText={setVenueName} /></Field>
              </>
            ) : null}
          </>
        ) : null}

        {step === "4" ? (
          <>
            <Text style={styles.hint}>Choose registration and submission deadlines.</Text>
            <Button variant="secondary" onPress={() => setShowDatePicker("regClose")}>
              Reg. Close: {regCloseDate.toDateString()}
            </Button>
            <Button variant="secondary" onPress={() => setShowDatePicker("subClose")}>
              Submit Close: {subCloseDate.toDateString()}
            </Button>
            {showDatePicker ? (
              <View style={{ gap: 6 }}>
                <DateTimePicker
                  value={showDatePicker === "regClose" ? regCloseDate : subCloseDate}
                  mode="date"
                  onChange={(_, d) => {
                    if (Platform.OS === "android") setShowDatePicker(null);
                    if (d) {
                      if (showDatePicker === "regClose") setRegCloseDate(d);
                      else setSubCloseDate(d);
                    }
                  }}
                />
                {Platform.OS === "ios" ? (
                  <Button variant="secondary" size="sm" onPress={() => setShowDatePicker(null)}>Done</Button>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {step === "5" ? (
          <>
            <SwitchRow label="Blind Judging Mode" description="Hide team names from judges" value={blindJudging} onValueChange={setBlindJudging} />
            <SwitchRow label="Enable Public Voting / Likes" value={hasPublicVoting} onValueChange={setHasPublicVoting} />
            <Text style={styles.hint}>Manage invited judges &amp; rubric weights in Organizer → Judging.</Text>
          </>
        ) : null}

        {step === "6" ? (
          <>
            <Field label="Total Cash Prize Pool (INR)"><Input value={prizePool} onChangeText={setPrizePool} keyboardType="number-pad" /></Field>
            <SwitchRow label="Issue Participation Certificates" value={hasCerts} onValueChange={setHasCerts} />
          </>
        ) : null}

        {step === "7" ? (
          <>
            <SwitchRow label="Send Starter Kit Confirmation Email" value={starterEnabled} onValueChange={setStarterEnabled} />
            <Field label="Email Subject"><Input value={starterSubject} onChangeText={setStarterSubject} /></Field>
          </>
        ) : null}

        {step === "8" ? (
          <>
            <SwitchRow label="Free Event (₹0 Entry)" value={isFree} onValueChange={setIsFree} />
            {!isFree ? (
              <Field label="Registration Fee (INR)" hint="Student pays ticket + ₹3 GST. You receive 98% net payout.">
                <Input value={entryFee} onChangeText={setEntryFee} keyboardType="number-pad" />
              </Field>
            ) : null}
            <View style={styles.readyBox}>
              <CheckCircle2 size={18} color={COLORS.emerald} />
              <Text style={styles.readyText}>Tap Publish to submit your hackathon for launch.</Text>
            </View>
          </>
        ) : null}
      </Card>

      <View style={styles.footerBtns}>
        {stepNum > 1 ? (
          <Button variant="secondary" style={{ flex: 1 }} fullWidth onPress={() => setStep(String(stepNum - 1) as typeof step)}>
            Back
          </Button>
        ) : null}
        <Button variant="secondary" loading={saving} onPress={saveDraft}>Save</Button>
        {stepNum < 8 ? (
          <Button
            variant="primary"
            style={{ flex: 1 }}
            fullWidth
            onPress={async () => {
              await saveDraft();
              setStep(String(stepNum + 1) as typeof step);
            }}
          >
            Save &amp; Next
          </Button>
        ) : (
          <Button variant="primary" style={{ flex: 1 }} fullWidth loading={publishing} onPress={publishEvent}>
            Publish Live
          </Button>
        )}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 12 },
  hint: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  readyBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 14, backgroundColor: COLORS.emeraldBg, borderWidth: 1, borderColor: COLORS.emeraldBorder },
  readyText: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 12.5, color: COLORS.emeraldText },
  footerBtns: { flexDirection: "row", gap: 8 },
});
