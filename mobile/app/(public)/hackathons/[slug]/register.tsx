import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, query, where } from "firebase/firestore";
import { CheckCircle2, ShieldCheck, Trophy } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatPaise } from "@/lib/format";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { RazorpayCheckoutModal, type RazorpaySuccessPayload } from "@/components/RazorpayCheckoutModal";
import { Badge, Button, Card, CardSkeleton, EmptyState, Field, Input, SelectPicker, SwitchRow, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { mobileEnv } from "@/lib/env";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useHackathonBySlug } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Modular mobile registration & 4-step post-registration workflow
 * matching src/app/(public)/hackathons/[slug]/register/page.tsx.
 * Uses Expo Go-friendly WebView RazorpayCheckoutModal!
 */
export default function HackathonRegisterScreen() {
  const { slug, code } = useLocalSearchParams<{ slug: string; code?: string }>();
  const router = useRouter();
  const toast = useToast();
  const { firebaseUser, user } = useAuth();
  const { data: h, isLoading } = useHackathonBySlug(slug);

  const { data: tiers } = useLiveQuery<Record<string, unknown>>(
    ["tiers", h?.id ?? null],
    h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.TICKET_TIERS), where("hackathonId", "==", h.id))
      : null
  );
  const { data: myRegs } = useLiveQuery<Record<string, unknown>>(
    ["reg-me", firebaseUser?.uid ?? null, h?.id ?? null],
    firebaseUser && h?.id && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("userId", "==", firebaseUser.uid), where("hackathonId", "==", h.id))
      : null
  );

  // Pre-registration state
  const [name, setName] = useState(user?.displayName || firebaseUser?.displayName || "");
  const [phone, setPhone] = useState((user as unknown as Record<string, string> | null)?.phone || "");
  const [college, setCollege] = useState(user?.college || "");
  React.useEffect(() => {
    if (user?.displayName && !name) setName(user.displayName);
    if (user?.college && !college) setCollege(user.college);
  }, [user, name, college]);
  const [entryMode, setEntryMode] = useState<"solo" | "team">(code ? "team" : "solo");
  const [inviteCode, setInviteCode] = useState(code || "");
  const [selectedTierId, setSelectedTierId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Razorpay WebView state
  const [rzpOpts, setRzpOpts] = useState<{
    key: string;
    orderId: string;
    amount: number;
    currency?: string;
    description?: string;
  } | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  // Post-registration 4-step workflow state
  const [step, setStep] = useState<"1" | "2" | "3" | "4">("1");
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState("");
  const [projTagline, setProjTagline] = useState("");
  const [idea, setIdea] = useState("");
  const [features, setFeatures] = useState("");
  const [howBuilt, setHowBuilt] = useState("");
  const [challenges, setChallenges] = useState("");
  const [learnings, setLearnings] = useState("");
  const [futurePlans, setFuturePlans] = useState("");
  const [techs, setTechs] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  const activeReg = useMemo(() => (myRegs ?? []).find((r) => r.status !== "cancelled"), [myRegs]);
  const tierOptions = (tiers ?? []).map((t) => ({
    label: `${String(t.name || "Pass")} — ${Number(t.priceInPaise || 0) === 0 ? "Free" : formatPaise(Number(t.priceInPaise), "INR")}`,
    value: String(t.id),
  }));
  const chosenTier = (tiers ?? []).find((t) => String(t.id) === selectedTierId) ?? (tiers ?? [])[0];
  const basePaise = chosenTier ? Number(chosenTier.priceInPaise || 0) : Number(h?.lowestTicketPriceInPaise || 0);
  const gstPaise = basePaise > 0 ? 300 : 0; // flat ₹3 GST per platform policy
  const finalPaise = Math.max(0, basePaise + gstPaise - couponDiscount);

  if (isLoading) return <View style={styles.pad}><CardSkeleton label="Loading registration..." /></View>;
  if (!h) return <View style={styles.pad}><EmptyState title="Hackathon not found" /></View>;

  if (!firebaseUser) {
    return (
      <View style={styles.pad}>
        <Card style={styles.authCard}>
          <Trophy size={32} color={COLORS.brand} />
          <Text style={styles.authTitle}>Sign in to register for {h.name}</Text>
          <Button variant="primary" fullWidth onPress={() => router.push("/(auth)/login" as never)}>
            Log in &amp; Continue
          </Button>
          <Button variant="secondary" fullWidth onPress={() => router.push("/(auth)/signup" as never)}>
            Create Account
          </Button>
        </Card>
      </View>
    );
  }

  async function applyCoupon() {
    if (!coupon.trim()) return;
    if (!chosenTier?.id) return toast.error("Select a ticket tier first.");
    try {
      const res = await api<{ ok?: boolean; discount?: number; reason?: string }>(
        `/api/coupons/validate?hackathonId=${encodeURIComponent(h!.id)}&tierId=${encodeURIComponent(String(chosenTier.id))}&code=${encodeURIComponent(coupon.trim().toUpperCase())}`
      );
      if (res.ok) {
        setCouponDiscount(res.discount ?? 0);
        toast.success("Coupon applied!");
      } else {
        toast.error(res.reason || "Invalid or expired coupon.");
      }
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function submitRegistration() {
    if (!name.trim()) return toast.error("Full name is required.");
    setSubmitting(true);
    try {
      const res = await api<{
        registrationId?: string;
        orderId?: string;
        razorpayOrderId?: string;
        keyId?: string;
        amount?: number;
        currency?: string;
        requiresPayment?: boolean;
        devBypass?: boolean;
      }>("/api/registrations", {
        method: "POST",
        body: {
          hackathonId: h!.id,
          tierId: chosenTier ? String(chosenTier.id) : undefined,
          fullName: name.trim(),
          phone: phone.trim(),
          college: college.trim(),
          participationMode: entryMode,
          inviteCode: inviteCode.trim() || undefined,
          couponCode: coupon.trim() ? coupon.trim().toUpperCase() : undefined,
        },
      });

      if (res.requiresPayment && res.razorpayOrderId) {
        setPendingOrderId(res.orderId || null);
        setRzpOpts({
          key: res.keyId || mobileEnv.razorpayKeyId,
          orderId: res.razorpayOrderId,
          amount: res.amount ?? finalPaise,
          currency: res.currency || "INR",
          description: `${h!.name} Registration`,
        });
      } else {
        toast.success("Registration confirmed!");
      }
    } catch (err) {
      toast.error(friendlyErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentSuccess(payload: RazorpaySuccessPayload) {
    setRzpOpts(null);
    try {
      await api("/api/payments/verify", {
        method: "POST",
        body: {
          orderId: pendingOrderId,
          razorpayOrderId: payload.razorpay_order_id,
          razorpayPaymentId: payload.razorpay_payment_id,
          razorpaySignature: payload.razorpay_signature,
        },
      });
      toast.success("Payment verified! You're registered.");
    } catch (err) {
      toast.error(friendlyErrorMessage(err, "Payment verification failed."));
    }
  }

  async function saveOverviewAndNext() {
    try {
      const res = await api<{ projectId?: string; id?: string }>("/api/projects/overview", {
        method: "POST",
        body: { hackathonId: h!.id, title: projTitle.trim(), tagline: projTagline.trim() },
      });
      if (res.projectId || res.id) setCreatedProjectId(res.projectId || res.id || null);
      toast.success("Project overview saved");
      setStep("3");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function saveDetailsAndNext() {
    if (!createdProjectId) return toast.error("Save Project Overview (Step 2) first.");
    const techList = techs.split(",").map((t) => t.trim()).filter(Boolean);
    if (techList.length === 0) return toast.error("Add at least one technology.");
    if (!githubUrl.trim() || !videoUrl.trim() || !docUrl.trim()) {
      return toast.error("GitHub, Demo Video & Documentation/Deck URLs are required.");
    }
    try {
      await api("/api/projects/details", {
        method: "POST",
        body: {
          hackathonId: h!.id,
          projectId: createdProjectId,
          description: `## Our Idea\n${idea}\n\n## Key Features\n${features}\n\n## How we developed\n${howBuilt}\n\n## Challenges Faced\n${challenges}\n\n## Key Learnings\n${learnings}\n\n## Future Plans\n${futurePlans}`,
          technologies: techList,
          repositoryUrl: githubUrl.trim(),
          demoVideoUrl: videoUrl.trim(),
          documentationUrl: docUrl.trim(),
          liveUrl: liveUrl.trim() || undefined,
        },
      });
      toast.success("Details saved");
      setStep("4");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function finalSubmit() {
    if (!acceptTerms) return toast.error("Please accept submission rules first.");
    if (!createdProjectId) return toast.error("Save Project Overview (Step 2) first.");
    const defaultTracks = (h!.tracks ?? []).length > 0 ? [h!.tracks![0].id] : ["general"];
    try {
      await api("/api/submissions/submit", {
        method: "POST",
        body: { hackathonId: h!.id, projectId: createdProjectId, trackIds: defaultTracks },
      });
      toast.success("Project submitted!");
      router.replace("/(dashboard)/submissions" as never);
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      <Text style={styles.heading}>{h.name}</Text>

      {activeReg ? (
        <>
          <Card style={styles.confirmedCard}>
            <CheckCircle2 size={22} color={COLORS.emerald} />
            <View style={{ flex: 1 }}>
              <Text style={styles.confirmedTitle}>You&apos;re Registered!</Text>
              <Text style={styles.confirmedSub}>Status: {String(activeReg.status || "confirmed")}</Text>
            </View>
          </Card>

          <Tabs
            value={step}
            onChange={setStep}
            items={[
              { key: "1", label: "1. Team" },
              { key: "2", label: "2. Overview" },
              { key: "3", label: "3. Details" },
              { key: "4", label: "4. Submit" },
            ]}
          />

          {step === "1" ? (
            <Card style={styles.card}>
              <Text style={styles.sub}>Manage your team or continue solo.</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="secondary" style={{ flex: 1 }} fullWidth onPress={() => router.push("/(dashboard)/teams" as never)}>
                  Manage Teams
                </Button>
                <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => setStep("2")}>
                  Next: Project
                </Button>
              </View>
            </Card>
          ) : null}

          {step === "2" ? (
            <Card style={styles.card}>
              <Field label="Project Name (max 60)" required>
                <Input value={projTitle} onChangeText={setProjTitle} maxLength={60} placeholder="EcoPulse AI" />
              </Field>
              <Field label="Tagline (max 200)" required>
                <Input value={projTagline} onChangeText={setProjTagline} maxLength={200} placeholder="One-line elevator pitch" />
              </Field>
              <Button variant="primary" fullWidth onPress={saveOverviewAndNext}>
                Save &amp; Continue
              </Button>
            </Card>
          ) : null}

          {step === "3" ? (
            <Card style={styles.card}>
              <Field label="Our Idea"><Textarea value={idea} onChangeText={setIdea} rows={3} placeholder="What problem are you solving?" /></Field>
              <Field label="Key Features"><Textarea value={features} onChangeText={setFeatures} rows={3} /></Field>
              <Field label="How We Developed"><Textarea value={howBuilt} onChangeText={setHowBuilt} rows={3} /></Field>
              <Field label="Challenges Faced"><Textarea value={challenges} onChangeText={setChallenges} rows={2} /></Field>
              <Field label="Key Learnings"><Textarea value={learnings} onChangeText={setLearnings} rows={2} /></Field>
              <Field label="Future Plans"><Textarea value={futurePlans} onChangeText={setFuturePlans} rows={2} /></Field>
              <Field label="Technologies (comma separated)" required><Input value={techs} onChangeText={setTechs} placeholder="React Native, Firebase, AI" /></Field>
              <Field label="GitHub Repo URL" required><Input value={githubUrl} onChangeText={setGithubUrl} autoCapitalize="none" autoCorrect={false} /></Field>
              <Field label="Demo Video URL (YouTube)" required><Input value={videoUrl} onChangeText={setVideoUrl} autoCapitalize="none" autoCorrect={false} /></Field>
              <Field label="Documentation / PPTX Deck URL" required><Input value={docUrl} onChangeText={setDocUrl} autoCapitalize="none" autoCorrect={false} /></Field>
              <Field label="Live Demo URL (optional)"><Input value={liveUrl} onChangeText={setLiveUrl} autoCapitalize="none" autoCorrect={false} /></Field>
              <Button variant="primary" fullWidth onPress={saveDetailsAndNext}>
                Save &amp; Review Submit
              </Button>
            </Card>
          ) : null}

          {step === "4" ? (
            <Card style={styles.card}>
              <Text style={styles.sub}>Confirm your project is ready for judging.</Text>
              <SwitchRow
                label="I agree to hackathon rules & original-work terms"
                value={acceptTerms}
                onValueChange={setAcceptTerms}
              />
              <Button variant="primary" size="lg" fullWidth onPress={finalSubmit}>
                Submit Project
              </Button>
            </Card>
          ) : null}
        </>
      ) : (
        <>
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Participant Details</Text>
            <Field label="Full Name" required><Input value={name} onChangeText={setName} /></Field>
            <Field label="Email"><Input value={firebaseUser.email || ""} editable={false} /></Field>
            <Field label="Phone"><Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98765 43210" /></Field>
            <Field label="College / Company"><Input value={college} onChangeText={setCollege} /></Field>
            <Tabs
              value={entryMode}
              onChange={setEntryMode}
              items={[
                { key: "solo", label: "Solo Builder" },
                { key: "team", label: "Join / Form Team" },
              ]}
            />
            {entryMode === "team" ? (
              <Field label="Team Invite Code (optional)">
                <Input value={inviteCode} onChangeText={setInviteCode} autoCapitalize="characters" placeholder="e.g. HX-1234" />
              </Field>
            ) : null}
          </Card>

          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Ticket &amp; Summary</Text>
            {tierOptions.length > 0 ? (
              <SelectPicker
                value={selectedTierId || String(chosenTier?.id || "")}
                options={tierOptions}
                onChange={setSelectedTierId}
                title="Select Ticket Tier"
              />
            ) : null}
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Input value={coupon} onChangeText={setCoupon} autoCapitalize="characters" placeholder="Coupon code" />
              </View>
              <Button variant="secondary" onPress={applyCoupon}>Apply</Button>
            </View>
            <View style={styles.summaryBox}>
              <View style={styles.sumRow}><Text style={styles.sumLbl}>Ticket</Text><Text style={styles.sumVal}>{formatPaise(basePaise, "INR")}</Text></View>
              {gstPaise > 0 ? <View style={styles.sumRow}><Text style={styles.sumLbl}>GST (flat)</Text><Text style={styles.sumVal}>{formatPaise(gstPaise, "INR")}</Text></View> : null}
              {couponDiscount > 0 ? <View style={styles.sumRow}><Text style={[styles.sumLbl, { color: COLORS.emeraldText }]}>Discount</Text><Text style={[styles.sumVal, { color: COLORS.emeraldText }]}>-{formatPaise(couponDiscount, "INR")}</Text></View> : null}
              <View style={[styles.sumRow, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 8 }]}>
                <Text style={styles.totalLbl}>Total</Text>
                <Text style={styles.totalVal}>{finalPaise === 0 ? "Free" : formatPaise(finalPaise, "INR")}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={14} color={COLORS.brand} />
              <Text style={styles.sub}>Secured by Razorpay Checkout</Text>
            </View>
            <Button variant="primary" size="lg" fullWidth loading={submitting} onPress={submitRegistration}>
              {finalPaise === 0 ? "Confirm Free Registration" : `Pay ${formatPaise(finalPaise, "INR")} & Register`}
            </Button>
          </Card>
        </>
      )}

      <RazorpayCheckoutModal
        visible={Boolean(rzpOpts)}
        options={rzpOpts}
        onSuccess={handlePaymentSuccess}
        onCancel={() => {
          setRzpOpts(null);
          toast.info("Payment cancelled.");
        }}
        onError={(msg) => {
          setRzpOpts(null);
          toast.error(msg);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  authCard: { padding: 24, alignItems: "center", gap: 12 },
  authTitle: { fontFamily: FONTS.display, fontSize: 18, color: COLORS.heading, textAlign: "center" },
  heading: { fontFamily: FONTS.displayExtra, fontSize: 22, color: COLORS.heading },
  card: { padding: 16, gap: 12 },
  cardTitle: { fontFamily: FONTS.display, fontSize: 16.5, color: COLORS.heading },
  sub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  confirmedCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldBorder },
  confirmedTitle: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.emeraldText },
  confirmedSub: { fontFamily: FONTS.bodySemi, fontSize: 12, color: COLORS.emeraldText },
  summaryBox: { backgroundColor: COLORS.bgApp, borderRadius: 14, padding: 12, gap: 6, borderWidth: 1, borderColor: COLORS.border },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumLbl: { fontFamily: FONTS.bodySemi, fontSize: 13, color: COLORS.textSecondary },
  sumVal: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.text },
  totalLbl: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  totalVal: { fontFamily: FONTS.stats, fontSize: 18, color: COLORS.brand },
});
