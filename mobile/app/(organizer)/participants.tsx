import React, { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { collection, limit, query, where } from "firebase/firestore";
import { CheckCircle2, Download, QrCode, Search, Users, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, CardSkeleton, EmptyState, Input, PageHeader, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { exportCsvFile } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Organizer Participants & NATIVE QR CHECK-IN SCANNER (`expo-camera`).
 * Replaces heavy web `jsqr` + `<video>` + `<canvas>` loop with 60fps native scanning!
 */
export default function OrganizerParticipantsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { firebaseUser, isSuperAdmin } = useAuth();
  const uid = firebaseUser?.uid;
  const [permission, requestPermission] = useCameraPermissions();

  const { data: regs, isLoading } = useLiveQuery<Record<string, unknown>>(
    ["org-participants", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () =>
          isSuperAdmin
            ? query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), limit(200))
            : query(collection(clientDb(), COLLECTIONS.REGISTRATIONS), where("organizerId", "==", uid), limit(200))
      : null
  );

  const [search, setSearch] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const lastScannedRef = useRef<{ code: string; at: number } | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (regs ?? []).filter((r) => !q || `${r.fullName || ""} ${r.email || ""} ${r.hackathonName || ""}`.toLowerCase().includes(q));
  }, [regs, search]);

  async function verifyTicket(rawCode: string, fromCamera = false) {
    const code = rawCode.trim();
    if (code.length < 3 || code.length > 200 || scanBusy) return;
    if (fromCamera) {
      const prev = lastScannedRef.current;
      if (prev && prev.code === code && Date.now() - prev.at < 3500) return;
      lastScannedRef.current = { code, at: Date.now() };
    }
    setScanBusy(true);
    try {
      const res = await api<{ attendeeName?: string; message?: string }>("/api/tickets/check-in", {
        method: "POST",
        body: { code },
      });
      setLastCheckIn(res.attendeeName || res.message || "Checked in successfully!");
      toast.success("Checked in!");
      setManualCode("");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    } finally {
      scanTimerRef.current = setTimeout(() => setScanBusy(false), 1200);
    }
  }

  async function decide(regId: string, decision: "approve" | "reject") {
    try {
      await api(`/api/registrations/${regId}/decision`, { method: "POST", body: { decision } });
      toast.success(decision === "approve" ? "Participant approved" : "Participant rejected");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  async function openScanner() {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        toast.error("Camera permission is required to scan QR tickets.");
        return;
      }
    }
    setLastCheckIn(null);
    setScannerOpen(true);
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="Participants"
        actions={
          <>
            <Button variant="primary" size="sm" leftIcon={<QrCode size={14} color={COLORS.white} />} onPress={openScanner}>
              Scan QR
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download size={14} color={COLORS.brand} />}
              onPress={() =>
                exportCsvFile(
                  "participants.csv",
                  ["Name", "Email", "Hackathon", "Status"],
                  filtered.map((r) => [r.fullName || "", r.email || "", r.hackathonName || "", r.status || ""])
                )
              }
            >
              CSV ({filtered.length})
            </Button>
          </>
        }
      />

      <Input value={search} onChangeText={setSearch} placeholder="Search participant or event..." leftIcon={<Search size={16} color={COLORS.brand} />} />

      {isLoading ? (
        <CardSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Users size={24} color={COLORS.brand} />} title="No participants found" />
      ) : (
        filtered.map((r) => (
          <Card key={String(r.id)} style={styles.card}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{String(r.fullName || r.userName || "Participant")}</Text>
                <Text style={styles.meta}>{String(r.email || "")}</Text>
              </View>
              <StatusBadge status={String(r.status || "confirmed")} />
            </View>
            <Text style={styles.meta}>{String(r.hackathonName || "")}</Text>
            {r.status === "pending_approval" ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="primary" size="sm" onPress={() => decide(String(r.id), "approve")}>Approve</Button>
                <Button variant="danger" size="sm" onPress={() => decide(String(r.id), "reject")}>Reject</Button>
              </View>
            ) : null}
          </Card>
        ))
      )}

      {/* Native QR Scanner Modal */}
      <Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}>
        <KeyboardAvoidingView style={[styles.scanRoot, { paddingTop: insets.top }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.scanHeader}>
            <Text style={styles.scanTitle}>Scan Ticket QR</Text>
            <Button variant="ghost" size="icon" accessibilityLabel="Close scanner" onPress={() => setScannerOpen(false)}>
              <X size={20} color={COLORS.white} />
            </Button>
          </View>

          <View style={styles.camWrap}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={({ data }) => {
                if (data && !scanBusy) verifyTicket(data, true);
              }}
            />
            <View pointerEvents="none" style={styles.viewfinder} />
          </View>

          <View style={[styles.scanFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {lastCheckIn ? (
              <View style={styles.checkedBox}>
                <CheckCircle2 size={18} color={COLORS.emerald} />
                <Text style={styles.checkedText}>{lastCheckIn}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Input
                  value={manualCode}
                  onChangeText={setManualCode}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Or enter ticket ID..."
                />
              </View>
              <Button variant="primary" onPress={() => verifyTicket(manualCode, false)}>Verify</Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 14, gap: 6 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  name: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  meta: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  scanRoot: { flex: 1, backgroundColor: "#0F172A" },
  scanHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 },
  scanTitle: { fontFamily: FONTS.display, fontSize: 18, color: COLORS.white },
  camWrap: { flex: 1, margin: 16, borderRadius: 24, overflow: "hidden", backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  viewfinder: { width: 220, height: 220, borderRadius: 24, borderWidth: 3, borderColor: "rgba(255,255,255,0.85)" },
  scanFooter: { backgroundColor: COLORS.white, padding: 16, gap: 10, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  checkedBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: COLORS.emeraldBg },
  checkedText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.emeraldText },
});
