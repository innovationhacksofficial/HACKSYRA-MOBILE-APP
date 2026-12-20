import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { Rocket, Search } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Badge, Button, Card, Field, Input, SelectPicker, SwitchRow } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, GRADIENTS, RADIUS } from "@/theme/tokens";

const LOGO = require("../assets/ih_logo.png");

const PRESET_SKILLS = [
  "React", "Next.js", "TypeScript", "Node.js", "Python", "AI / ML", "LLMs", "Flutter",
  "React Native", "Firebase", "Supabase", "UI/UX", "Figma", "Web3", "Solidity", "Rust",
  "Go", "Java", "C++", "FastAPI", "Docker", "Kubernetes", "DevOps", "Data Science",
  "Computer Vision", "NLP", "AR / VR", "IoT", "Cybersecurity", "Product",
];

const PRESET_INTERESTS = [
  "Generative AI", "Web3 & DeFi", "ClimateTech", "HealthTech", "FinTech", "EdTech",
  "Mobile Apps", "SaaS Tools", "Open Source", "Gaming", "Cybersecurity", "IoT & Hardware",
  "Social Impact", "Developer Tools",
];

const COUNTRIES = [
  { label: "India", value: "IN" },
  { label: "United States", value: "US" },
  { label: "United Kingdom", value: "GB" },
  { label: "Singapore", value: "SG" },
  { label: "Canada", value: "CA" },
  { label: "Australia", value: "AU" },
  { label: "Germany", value: "DE" },
  { label: "Other", value: "OTHER" },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { firebaseUser, user } = useAuth();

  const [country, setCountry] = useState(user?.country || "IN");
  const [college, setCollege] = useState(user?.college || "");
  const [gradYear, setGradYear] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [lft, setLft] = useState(true);
  const [skillQuery, setSkillQuery] = useState("");
  const [skills, setSkills] = useState<string[]>(user?.skills ?? []);
  const [interests, setInterests] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const firstName = (user?.displayName || firebaseUser?.displayName || "Builder").split(" ")[0];
  const filteredSkills = PRESET_SKILLS.filter((s) =>
    s.toLowerCase().includes(skillQuery.trim().toLowerCase())
  );

  function toggleSkill(s: string) {
    setSkills((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : prev.length < 10 ? [...prev, s] : prev
    );
  }

  function toggleInterest(i: string) {
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  }

  async function save(skip = false) {
    if (!firebaseUser || !firebaseReady()) {
      router.replace("/(dashboard)" as never);
      return;
    }
    setSaving(true);
    try {
      const payload = skip
        ? { onboardingCompleted: true, updatedAt: serverTimestamp() }
        : {
            country,
            college: college.trim(),
            graduationYear: gradYear.trim(),
            githubUrl: github.trim(),
            linkedinUrl: linkedin.trim(),
            lookingForTeam: lft,
            skills,
            interests,
            onboardingCompleted: true,
            updatedAt: serverTimestamp(),
          };
      const db = clientDb();
      await Promise.all([
        updateDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid), payload),
        updateDoc(doc(db, COLLECTIONS.USER_PROFILES, firebaseUser.uid), payload),
      ]);
      toast.success(skip ? "You can finish setup anytime in Settings." : "Profile ready!");
      router.replace("/(dashboard)" as never);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <LinearGradient colors={["#EEF4FF", "#F7FAFF", "#FFFFFF"]} style={{ flex: 1 }}>
      {/* Sticky header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Image source={LOGO} style={{ width: 28, height: 28 }} contentFit="contain" />
          <View>
            <Text style={styles.brandText}>HACKSYRA</Text>
            <Text style={styles.tagText}>Quick Profile Setup</Text>
          </View>
        </View>
        <Button variant="ghost" size="sm" onPress={() => save(true)}>
          Skip for now
        </Button>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} contentContainerStyle={styles.scroll}>
        <Card style={styles.welcomeCard}>
          <LinearGradient colors={[...GRADIENTS.primary]} style={styles.rocketTile}>
            <Rocket size={24} color={COLORS.white} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={styles.welcomeTitle}>Welcome, {firstName}!</Text>
            <Text style={styles.welcomeSub}>Personalize your hackathon feed & team matches in 30 seconds.</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Location, College & Links</Text>
          <Field label="Country">
            <SelectPicker value={country} options={COUNTRIES} onChange={setCountry} title="Select Country" />
          </Field>
          <Field label="College / Organization">
            <Input value={college} onChangeText={setCollege} placeholder="e.g. Anna University, Chennai" />
          </Field>
          <Field label="Graduation Year">
            <Input value={gradYear} onChangeText={setGradYear} keyboardType="number-pad" placeholder="2027" />
          </Field>
          <Field label="GitHub URL">
            <Input value={github} onChangeText={setGithub} autoCapitalize="none" placeholder="https://github.com/you" />
          </Field>
          <Field label="LinkedIn URL">
            <Input value={linkedin} onChangeText={setLinkedin} autoCapitalize="none" placeholder="https://linkedin.com/in/you" />
          </Field>
          <SwitchRow
            label="Open to joining teams"
            description="Show the LFT badge on your builder profile"
            value={lft}
            onValueChange={setLft}
          />
        </Card>

        <Card style={styles.section}>
          <View style={styles.secHeadRow}>
            <Text style={styles.sectionTitle}>Your Skills</Text>
            <Badge tone="blue">{skills.length}/10 selected</Badge>
          </View>
          <Input
            value={skillQuery}
            onChangeText={setSkillQuery}
            placeholder="Filter skills..."
            leftIcon={<Search size={15} color={COLORS.brand} />}
          />
          <View style={styles.chipWrap}>
            {filteredSkills.map((s) => {
              const active = skills.includes(s);
              return (
                <Pressable key={s} onPress={() => toggleSkill(s)} style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.secHeadRow}>
            <Text style={styles.sectionTitle}>Hackathon Interests</Text>
            <Badge tone="amber">{interests.length} selected</Badge>
          </View>
          <View style={styles.chipWrap}>
            {PRESET_INTERESTS.map((i) => {
              const active = interests.includes(i);
              return (
                <Pressable key={i} onPress={() => toggleInterest(i)} style={[styles.chip, active && styles.chipAmber]}>
                  <Text style={[styles.chipText, active && { color: COLORS.amberText }]}>{i}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </ScrollView>

      {/* Sticky mobile bottom CTA bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Button variant="secondary" onPress={() => save(true)} style={{ flex: 1 }} fullWidth>
          Skip
        </Button>
        <Button variant="primary" loading={saving} onPress={() => save(false)} style={{ flex: 2 }} fullWidth>
          Finish Setup
        </Button>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSoft,
  },
  brandText: { fontFamily: FONTS.displayExtra, fontSize: 14, color: COLORS.heading },
  tagText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.brand },
  scroll: { padding: 16, gap: 16, paddingBottom: 100 },
  welcomeCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 18 },
  rocketTile: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  welcomeTitle: { fontFamily: FONTS.display, fontSize: 19, color: COLORS.heading },
  welcomeSub: { fontFamily: FONTS.body, fontSize: 12.5, color: COLORS.textSecondary, lineHeight: 18 },
  section: { padding: 18, gap: 12 },
  secHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.heading },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface3,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.brand50, borderColor: COLORS.brand },
  chipAmber: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberBorder },
  chipText: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.slate700 },
  chipTextActive: { color: COLORS.brand, fontFamily: FONTS.bodyBold },
  bottomBar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSoft,
  },
});
