import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Globe, RefreshCw } from "lucide-react-native";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { Button, Card, PageHeader, StatCard } from "@/components/ui";
import { api } from "@/lib/api";
import { mobileEnv } from "@/lib/env";
import { openExternalUrl } from "@/lib/files";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS } from "@/theme/tokens";

/**
 * Lightweight mobile SEO status view. Full desktop SERP editor opens cleanly in web browser.
 */
export default function AdminSeoScreen() {
  const toast = useToast();
  const { data, refetch, isFetching } = useQuery({
    queryKey: ["admin-seo-summary"],
    queryFn: () => api<{ avgScore?: number; sitemapCount?: number; issuesCount?: number }>("/api/admin/seo"),
  });

  async function pingIndexNow() {
    try {
      await api("/api/indexnow", { method: "POST", body: {} });
      toast.success("IndexNow pinged!");
    } catch (err) {
      toast.error(friendlyErrorMessage(err));
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={styles.root} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <PageHeader
        title="SEO & Growth"
        subtitle="Quick health status & IndexNow trigger."
        actions={
          <>
            <Button variant="secondary" size="sm" loading={isFetching} leftIcon={<RefreshCw size={13} color={COLORS.brand} />} onPress={() => refetch()}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" leftIcon={<Globe size={13} color={COLORS.white} />} onPress={pingIndexNow}>
              Ping IndexNow
            </Button>
          </>
        }
      />

      <StatCard label="Avg SEO Score" value={data?.avgScore ?? "—"} tone="blue" />
      <StatCard label="Sitemap URLs" value={data?.sitemapCount ?? "—"} tone="green" />
      <StatCard label="Needs Attention" value={data?.issuesCount ?? "—"} tone="amber" />

      <Card style={styles.card}>
        <Text style={styles.meta}>Use the full web admin console for live Google SERP previews, redirects &amp; meta overrides.</Text>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ExternalLink size={14} color={COLORS.brand} />}
          onPress={() => openExternalUrl(`${mobileEnv.appUrl}/admin/seo`)}
        >
          Open Full Web SEO Editor
        </Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  card: { padding: 16, gap: 10 },
  meta: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
});
