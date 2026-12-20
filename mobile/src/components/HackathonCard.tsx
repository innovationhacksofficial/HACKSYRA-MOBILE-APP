import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Bookmark, Calendar, MapPin, Trophy, Users } from "lucide-react-native";
import type { Hackathon } from "@shared/types";
import { formatDate, formatPaise } from "@/lib/format";
import { computeLiveStatus } from "@shared/lib/domain/status";
import { Badge, StatusBadge } from "@/components/ui";
import { COLORS, FONTS, GRADIENTS, RADIUS, SHADOWS } from "@/theme/tokens";

function getPrizeLabel(h: Hackathon): string {
  if (h.totalPrizeInPaise && h.totalPrizeInPaise > 0) {
    return formatPaise(h.totalPrizeInPaise, "INR");
  }
  return "Certificates & Swag";
}

function isFreeEvent(h: Hackathon): boolean {
  if (h.isFree !== undefined) return Boolean(h.isFree);
  return !h.lowestTicketPriceInPaise || h.lowestTicketPriceInPaise <= 0;
}

/**
 * Exact mobile replica of HACKSYRA HackathonCard (`src/components/hackathons/HackathonCard.tsx`).
 */
export function HackathonCard({
  hackathon,
  bookmarked = false,
  onToggleBookmark,
  variant = "card",
}: {
  hackathon: Hackathon;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  variant?: "card" | "row";
}) {
  const router = useRouter();
  const liveStatus = computeLiveStatus(hackathon as unknown as Parameters<typeof computeLiveStatus>[0]);
  const free = isFreeEvent(hackathon);
  const prize = getPrizeLabel(hackathon);
  const href = `/(public)/hackathons/${hackathon.slug || hackathon.id}`;

  if (variant === "row") {
    return (
      <Pressable
        onPress={() => router.push(href as never)}
        style={({ pressed }) => [styles.rowCard, pressed && { opacity: 0.94 }]}
      >
        <LinearGradient
          colors={[...GRADIENTS.primary]}
          style={styles.rowRibbon}
        />
        <View style={styles.rowThumbWrap}>
          {hackathon.coverImage || hackathon.logoImage ? (
            <Image
              source={{ uri: hackathon.logoImage || hackathon.coverImage }}
              style={styles.rowThumb}
              contentFit="cover"
            />
          ) : (
            <LinearGradient colors={[COLORS.brand, COLORS.aqua]} style={styles.rowThumb}>
              <Trophy size={22} color={COLORS.white} />
            </LinearGradient>
          )}
        </View>
        <View style={styles.rowBody}>
          <View style={styles.topMetaRow}>
            <StatusBadge status={liveStatus} />
            <View style={[styles.pillMini, free ? styles.freePill : styles.paidPill]}>
              <Text style={[styles.pillMiniText, free ? styles.freePillText : styles.paidPillText]}>
                {free ? "Free" : "Paid"}
              </Text>
            </View>
          </View>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {hackathon.name}
          </Text>
          {hackathon.tagline ? (
            <Text style={styles.rowTagline} numberOfLines={1}>
              {hackathon.tagline}
            </Text>
          ) : null}
          <View style={styles.statsRow}>
            <View style={styles.metaChip}>
              <Trophy size={12} color={COLORS.amber} />
              <Text style={styles.metaChipTextAmber} numberOfLines={1}>
                {prize}
              </Text>
            </View>
            <View style={styles.metaChip}>
              <Users size={12} color={COLORS.brand} />
              <Text style={styles.metaChipText}>
                {hackathon.registrationCount ?? 0}
              </Text>
            </View>
            <View style={styles.metaChip}>
              <MapPin size={12} color={COLORS.textMuted} />
              <Text style={styles.metaChipText}>
                {hackathon.mode || "online"}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => router.push(href as never)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] }]}
    >
      <View style={styles.coverWrap}>
        {hackathon.coverImage ? (
          <Image
            source={{ uri: hackathon.coverImage }}
            style={styles.cover}
            contentFit="cover"
          />
        ) : (
          <LinearGradient colors={[COLORS.brandDark, COLORS.brand, COLORS.aqua400]} style={styles.cover}>
            <Trophy size={34} color="rgba(255,255,255,0.85)" />
            <Text style={styles.coverFallbackTitle} numberOfLines={1}>
              {hackathon.name}
            </Text>
          </LinearGradient>
        )}
        <View style={styles.coverOverlayTop}>
          <StatusBadge status={liveStatus} />
          {onToggleBookmark ? (
            <Pressable
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                onToggleBookmark();
              }}
              style={styles.bookmarkBtn}
            >
              <Bookmark
                size={16}
                color={bookmarked ? COLORS.brand : COLORS.slate700}
                fill={bookmarked ? COLORS.brand : "none"}
              />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.coverOverlayBottom}>
          <View style={[styles.pillMini, { backgroundColor: "rgba(255,255,255,0.95)", borderColor: COLORS.brand200 }]}>
            <Text style={[styles.pillMiniText, { color: COLORS.heading }]}>
              {(hackathon.mode || "online").toUpperCase()}
            </Text>
          </View>
          <View style={[styles.pillMini, free ? styles.freePill : styles.paidPill]}>
            <Text style={[styles.pillMiniText, free ? styles.freePillText : styles.paidPillText]}>
              {free ? "FREE" : "PAID"}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.title} numberOfLines={2}>
          {hackathon.name}
        </Text>
        {hackathon.tagline ? (
          <Text style={styles.tagline} numberOfLines={2}>
            {hackathon.tagline}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.prizePill}>
            <Trophy size={12} color={COLORS.amber} />
            <Text style={styles.prizePillText} numberOfLines={1}>
              {prize}
            </Text>
          </View>
          <View style={styles.metaChip}>
            <Users size={12} color={COLORS.textMuted} />
            <Text style={styles.metaChipText}>
              {hackathon.registrationCount ?? 0} joined
            </Text>
          </View>
        </View>

        {hackathon.startDate ? (
          <View style={[styles.metaChip, { marginTop: 2 }]}>
            <Calendar size={12} color={COLORS.brand} />
            <Text style={styles.dateText}>
              {formatDate(hackathon.startDate)}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    borderWidth: 2,
    borderColor: "rgba(21,101,216,0.55)",
    overflow: "hidden",
    ...SHADOWS.card,
  },
  coverWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: COLORS.brand50,
    position: "relative",
  },
  cover: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  coverFallbackTitle: {
    fontFamily: FONTS.display,
    fontSize: 15,
    color: COLORS.white,
    paddingHorizontal: 16,
  },
  coverOverlayTop: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  coverOverlayBottom: {
    position: "absolute",
    bottom: 10,
    left: 10,
    flexDirection: "row",
    gap: 6,
  },
  bookmarkBtn: {
    width: 34,
    height: 34,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 16,
    lineHeight: 22,
    color: COLORS.heading,
  },
  tagline: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 4,
  },
  prizePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
    borderWidth: 1.5,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    flexShrink: 1,
  },
  prizePillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: COLORS.amberText,
  },
  pillMini: {
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
  },
  pillMiniText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
  },
  freePill: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  freePillText: { color: COLORS.emeraldText },
  paidPill: {
    backgroundColor: "#EFF6FF",
    borderColor: COLORS.brand,
  },
  paidPillText: { color: COLORS.brand },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaChipText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    textTransform: "capitalize",
  },
  metaChipTextAmber: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: COLORS.amberText,
  },
  dateText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11.5,
    color: COLORS.brand,
  },
  // Horizontal row variant
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    borderWidth: 1.5,
    borderColor: COLORS.borderSoft,
    overflow: "hidden",
    paddingRight: 12,
    gap: 12,
    ...SHADOWS.xs,
  },
  rowRibbon: {
    width: 5,
    alignSelf: "stretch",
  },
  rowThumbWrap: {
    paddingVertical: 12,
  },
  rowThumb: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    paddingVertical: 12,
    gap: 4,
  },
  topMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowTitle: {
    fontFamily: FONTS.display,
    fontSize: 14.5,
    color: COLORS.heading,
  },
  rowTagline: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
});
