import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc } from "firebase/firestore";
import { Printer, ShieldCheck } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { formatDate } from "@/lib/format";
import { formatPaise } from "@/lib/format";
import { Button, Card, CardSkeleton, EmptyState, StatusBadge } from "@/components/ui";
import { printHtmlReceipt } from "@/lib/files";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveDoc } from "@/lib/live";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";

export default function ReceiptDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const { data: order, isLoading } = useLiveDoc<Record<string, unknown>>(
    ["order-receipt", orderId],
    orderId && firebaseReady() ? () => doc(clientDb(), COLLECTIONS.ORDERS, orderId) : null
  );

  if (isLoading) return <View style={styles.pad}><CardSkeleton /></View>;
  if (!order) return <View style={styles.pad}><EmptyState title="Receipt not found" /></View>;

  const total = Number(order.totalInPaise || order.amountInPaise || 0);
  const gst = Number(order.gstInPaise || 0);
  const discount = Number(order.discountInPaise || 0);
  const base = Math.max(0, total - gst + discount);

  async function handlePrint() {
    const html = `<html><body style="font-family:sans-serif;padding:24px;">
      <h2>HACKSYRA Receipt</h2>
      <p><strong>Event:</strong> ${String(order!.hackathonName || "")}</p>
      <p><strong>Order:</strong> ${String(order!.orderNumber || order!.id)}</p>
      <p><strong>Status:</strong> ${String(order!.status || "")}</p>
      <hr/>
      <p>Subtotal: ${formatPaise(base, "INR")}</p>
      ${discount > 0 ? `<p>Discount: -${formatPaise(discount, "INR")}</p>` : ""}
      ${gst > 0 ? `<p>GST: ${formatPaise(gst, "INR")}</p>` : ""}
      <h3>Total Paid: ${formatPaise(total, "INR")}</h3>
      ${order!.razorpayPaymentId ? `<p>Payment Ref: ${String(order!.razorpayPaymentId)}</p>` : ""}
    </body></html>`;
    await printHtmlReceipt(html);
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Button variant="ghost" size="sm" onPress={() => router.back()}>← Payments</Button>
        <Button variant="secondary" size="sm" leftIcon={<Printer size={14} color={COLORS.brand} />} onPress={handlePrint}>
          Print / PDF
        </Button>
      </View>

      <Card style={styles.card}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>HACKSYRA Receipt</Text>
            <Text style={styles.event}>{String(order.hackathonName || "Event")}</Text>
            <Text style={styles.mono}>{String(order.orderNumber || order.id)}</Text>
          </View>
          <StatusBadge status={String(order.status || "paid")} />
        </View>

        <View style={styles.breakdown}>
          <View style={styles.line}><Text style={styles.lbl}>Subtotal</Text><Text style={styles.val}>{formatPaise(base, "INR")}</Text></View>
          {discount > 0 ? <View style={styles.line}><Text style={[styles.lbl, { color: COLORS.emeraldText }]}>Discount</Text><Text style={[styles.val, { color: COLORS.emeraldText }]}>-{formatPaise(discount, "INR")}</Text></View> : null}
          {gst > 0 ? <View style={styles.line}><Text style={styles.lbl}>GST</Text><Text style={styles.val}>{formatPaise(gst, "INR")}</Text></View> : null}
          <View style={[styles.line, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 8 }]}>
            <Text style={styles.totalLbl}>Total Paid</Text>
            <Text style={styles.totalVal}>{formatPaise(total, "INR")}</Text>
          </View>
        </View>

        <Text style={styles.meta}>Paid on {formatDate(order.paidAt as never || order.createdAt as never)}</Text>
        {order.razorpayPaymentId ? (
          <View style={styles.refRow}>
            <ShieldCheck size={14} color={COLORS.brand} />
            <Text style={styles.mono}>{String(order.razorpayPaymentId)}</Text>
          </View>
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  pad: { flex: 1, padding: 16, backgroundColor: COLORS.bgApp },
  card: { padding: 20, gap: 14 },
  title: { fontFamily: FONTS.displayExtra, fontSize: 19, color: COLORS.heading },
  event: { fontFamily: FONTS.bodySemi, fontSize: 14, color: COLORS.textSecondary },
  mono: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.brand, marginTop: 2 },
  breakdown: { backgroundColor: COLORS.bgApp, borderRadius: RADIUS.lg, padding: 14, gap: 8, borderWidth: 1, borderColor: COLORS.border },
  line: { flexDirection: "row", justifyContent: "space-between" },
  lbl: { fontFamily: FONTS.bodySemi, fontSize: 13, color: COLORS.textSecondary },
  val: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.text },
  totalLbl: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.heading },
  totalVal: { fontFamily: FONTS.stats, fontSize: 19, color: COLORS.brand },
  meta: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.textMuted },
  refRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
