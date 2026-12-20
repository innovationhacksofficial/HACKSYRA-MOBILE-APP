import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { collection, limit, query, where } from "firebase/firestore";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, Field, Input, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

export default function OrganizerSettingsScreen() {
  const toast = useToast();
  const { firebaseUser, user } = useAuth();
  const { data: orgs } = useLiveQuery<Record<string, unknown>>(
    ["my-org", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.ORGANIZATIONS), where("ownerId", "==", firebaseUser.uid), limit(1))
      : null
  );
  const org = orgs?.[0];

  const [holder, setHolder] = useState("");
  const [bank, setBank] = useState("");
  const [account, setAccount] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [phone, setPhone] = useState((user as unknown as Record<string, string> | null)?.phone || "");
  const [email, setEmail] = useState(firebaseUser?.email || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!org) return;
    const payout = (org.payoutDetails || {}) as Record<string, string>;
    if (payout.accountHolderName) setHolder(payout.accountHolderName);
    if (payout.bankName) setBank(payout.bankName);
    if (payout.accountNumber) {
      setAccount(payout.accountNumber);
      setConfirmAccount(payout.accountNumber);
    }
    if (payout.ifscCode) setIfsc(payout.ifscCode);
  }, [org]);

  async function save() {
    if (account !== confirmAccount) return toast.error("Account numbers do not match.");
    if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase())) {
      return toast.error("Invalid IFSC format (e.g. HDFC0001234).");
    }
    setSaving(true);
    try {
      await api("/api/organizer/organization", {
        method: "POST",
        body: {
          accountHolderName: holder.trim(),
          bankName: bank.trim(),
          accountNumber: account.trim(),
          ifscCode: ifsc.trim().toUpperCase(),
          phone: phone.trim(),
          email: email.trim(),
          submitForVerification: true,
        },
      });
      toast.success("Bank payout details saved!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Payout & Bank Settings"
        badge={org?.verificationStatus ? <StatusBadge status={String(org.verificationStatus)} /> : undefined}
      />
      <Card strong style={styles.card}>
        <Text style={styles.note}>98% net payout after 2% platform fee (+ ₹3 flat GST on paid tickets).</Text>
        <Field label="Account Holder Name" required><Input value={holder} onChangeText={setHolder} /></Field>
        <Field label="Bank Name" required><Input value={bank} onChangeText={setBank} /></Field>
        <Field label="Account Number" required><Input value={account} onChangeText={setAccount} keyboardType="number-pad" /></Field>
        <Field label="Confirm Account Number" required><Input value={confirmAccount} onChangeText={setConfirmAccount} keyboardType="number-pad" /></Field>
        <Field label="IFSC Code" required><Input value={ifsc} onChangeText={setIfsc} autoCapitalize="characters" placeholder="HDFC0001234" /></Field>
        <Field label="Phone" required><Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" /></Field>
        <Field label="Email" required><Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" /></Field>
        <Button variant="primary" fullWidth loading={saving} onPress={save}>Save &amp; Submit for Verification</Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 12 },
  note: { fontFamily: FONTS.bodySemi, fontSize: 12.5, color: COLORS.brand },
});
