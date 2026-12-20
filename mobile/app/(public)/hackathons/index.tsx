import React, { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { collection, deleteDoc, doc, serverTimestamp, setDoc, where, query } from "firebase/firestore";
import { Compass, Filter, Search } from "lucide-react-native";
import { COLLECTIONS } from "@shared/lib/firebase/collections";
import { computeLiveStatus } from "@shared/lib/domain/status";
import { HackathonCard } from "@/components/HackathonCard";
import { Button, CardSkeleton, EmptyState, Input, SelectPicker, Sheet, SwitchRow, Tabs } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useListedHackathons } from "@/lib/hooks";
import { useLiveQuery } from "@/lib/live";
import { useToast } from "@/lib/toast";
import { COLORS, FONTS, GRADIENTS, RADIUS } from "@/theme/tokens";

export default function HackathonsDirectoryScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const toast = useToast();
  const { firebaseUser } = useAuth();
  const { data: hackathons, isLoading } = useListedHackathons({ limit: 100 });
  const { data: bookmarks } = useLiveQuery<{ id: string; hackathonId: string }>(
    ["bookmarks", firebaseUser?.uid ?? null],
    firebaseUser && firebaseReady()
      ? () => query(collection(clientDb(), COLLECTIONS.BOOKMARKS), where("userId", "==", firebaseUser.uid))
      : null
  );

  const [search, setSearch] = useState(params.q || "");
  const [sort, setSort] = useState<"soon" | "prize" | "recent">("soon");
  const [view, setView] = useState<"card" | "row">("card");
  const [filterOpen, setFilterOpen] = useState(false);
  const [mode, setMode] = useState("all");
  const [fee, setFee] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [soloOnly, setSoloOnly] = useState(false);

  const bookmarkedIds = useMemo(
    () => new Set((bookmarks ?? []).map((b) => b.hackathonId || b.id)),
    [bookmarks]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = (hackathons ?? []).filter((h) => {
      if (q && !`${h.name} ${h.tagline || ""} ${h.category || ""} ${h.themes?.join(" ") || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (mode !== "all" && (h.mode || "online") !== mode) return false;
      if (fee === "free" && !(h.isFree ?? (!h.lowestTicketPriceInPaise || h.lowestTicketPriceInPaise <= 0))) return false;
      if (fee === "paid" && (h.isFree ?? (!h.lowestTicketPriceInPaise || h.lowestTicketPriceInPaise <= 0))) return false;
      if (statusFilter !== "all") {
        const s = computeLiveStatus(h as unknown as Parameters<typeof computeLiveStatus>[0]);
        if (s !== statusFilter) return false;
      }
      if (soloOnly && h.allowSolo === false) return false;
      return true;
    });

    if (sort === "prize") {
      list = [...list].sort((a, b) => (b.totalPrizeInPaise ?? 0) - (a.totalPrizeInPaise ?? 0));
    }
    return list;
  }, [hackathons, search, mode, fee, statusFilter, soloOnly, sort]);

  async function toggleBookmark(hackathonId: string) {
    if (!firebaseUser) {
      toast.info("Sign in to save hackathons.");
      return;
    }
    try {
      const ref = doc(clientDb(), COLLECTIONS.BOOKMARKS, `${firebaseUser.uid}_${hackathonId}`);
      if (bookmarkedIds.has(hackathonId)) {
        await deleteDoc(ref);
      } else {
        await setDoc(ref, {
          userId: firebaseUser.uid,
          hackathonId,
          createdAt: serverTimestamp(),
        });
        toast.success("Saved to bookmarks!");
      }
    } catch {
      toast.error("Could not update bookmark.");
    }
  }

  return (
    <View style={styles.root}>
      {/* Fixed search header OUTSIDE FlatList so typing NEVER remounts TextInput or blurs keyboard! */}
      <View>
        <LinearGradient colors={[...GRADIENTS.directoryHero]} style={styles.hero}>
          <Text style={styles.heroKicker}>EXPLORE GLOBAL CHALLENGES</Text>
          <Text style={styles.heroTitle}>Discover Hackathons</Text>
          <Text style={styles.heroSub}>Find online &amp; in-person events, join teams, and ship your next winning build.</Text>
          <View style={styles.searchRow}>
            <View style={{ flex: 1 }}>
              <Input
                value={search}
                onChangeText={setSearch}
                placeholder="Search AI, Web3, student..."
                leftIcon={<Search size={16} color={COLORS.brand} />}
              />
            </View>
            <Pressable onPress={() => setFilterOpen(true)} accessibilityLabel="Open filters" style={styles.filterBtn}>
              <Filter size={18} color={COLORS.brand} />
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.controls}>
          <View style={styles.countRow}>
            <Text style={styles.countText}>{filtered.length} hackathons</Text>
            <View style={styles.viewToggle}>
              <Pressable onPress={() => setView("card")} style={[styles.vtBtn, view === "card" && styles.vtBtnActive]}>
                <Text style={[styles.vtText, view === "card" && { color: COLORS.brand }]}>Cards</Text>
              </Pressable>
              <Pressable onPress={() => setView("row")} style={[styles.vtBtn, view === "row" && styles.vtBtnActive]}>
                <Text style={[styles.vtText, view === "row" && { color: COLORS.brand }]}>List</Text>
              </Pressable>
            </View>
          </View>

          <Tabs
            variant="underline"
            value={sort}
            onChange={setSort}
            items={[
              { key: "soon", label: "Starting soon" },
              { key: "prize", label: "Prize pool" },
              { key: "recent", label: "Recently added" },
            ]}
          />
        </View>
      </View>

      <FlatList
        data={isLoading ? [] : filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={16}
        windowSize={7}
        scrollEventThrottle={16}
        overScrollMode="never"
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 32, gap: 14 }}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            <HackathonCard
              hackathon={item}
              variant={view}
              bookmarked={bookmarkedIds.has(item.id)}
              onToggleBookmark={() => toggleBookmark(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: 16 }}>
            {isLoading ? (
              <CardSkeleton label="Loading hackathons..." />
            ) : (
              <EmptyState
                icon={<Compass size={24} color={COLORS.brand} />}
                title="No matching hackathons"
                description="Try clearing your search or filters."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      setSearch("");
                      setMode("all");
                      setFee("all");
                      setStatusFilter("all");
                      setSoloOnly(false);
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            )}
          </View>
        }
      />

      <Sheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter Hackathons"
        footer={
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              variant="secondary"
              style={{ flex: 1 }}
              fullWidth
              onPress={() => {
                setMode("all");
                setFee("all");
                setStatusFilter("all");
                setSoloOnly(false);
              }}
            >
              Clear
            </Button>
            <Button variant="primary" style={{ flex: 1 }} fullWidth onPress={() => setFilterOpen(false)}>
              Apply ({filtered.length})
            </Button>
          </View>
        }
      >
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <Text style={styles.fLbl}>LOCATION MODE</Text>
            <SelectPicker
              value={mode}
              onChange={setMode}
              options={[
                { label: "All Modes", value: "all" },
                { label: "Online", value: "online" },
                { label: "In-Person / Offline", value: "offline" },
                { label: "Hybrid", value: "hybrid" },
              ]}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.fLbl}>STATUS</Text>
            <SelectPicker
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: "All Statuses", value: "all" },
                { label: "Registration Open", value: "registration_open" },
                { label: "Live Now", value: "ongoing" },
                { label: "Upcoming", value: "upcoming" },
                { label: "Ended", value: "ended" },
              ]}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.fLbl}>ENTRY FEE</Text>
            <SelectPicker
              value={fee}
              onChange={setFee}
              options={[
                { label: "All Events", value: "all" },
                { label: "Free Only", value: "free" },
                { label: "Paid Only", value: "paid" },
              ]}
            />
          </View>
          <SwitchRow label="Solo builders allowed" value={soloOnly} onValueChange={setSoloOnly} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgApp },
  hero: { padding: 18, gap: 8 },
  heroKicker: { fontFamily: FONTS.bodyBold, fontSize: 10, letterSpacing: 1, color: "#7DD3FC" },
  heroTitle: { fontFamily: FONTS.displayExtra, fontSize: 25, color: COLORS.white },
  heroSub: { fontFamily: FONTS.body, fontSize: 13, color: "rgba(255,255,255,0.86)", lineHeight: 19 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 99,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  controls: { paddingHorizontal: 16, paddingTop: 14, gap: 8 },
  countRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  countText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.slate700 },
  viewToggle: { flexDirection: "row", backgroundColor: COLORS.white, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, padding: 2 },
  vtBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  vtBtnActive: { backgroundColor: COLORS.brand50 },
  vtText: { fontFamily: FONTS.bodyBold, fontSize: 11.5, color: COLORS.textSecondary },
  fLbl: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.text, letterSpacing: 0.6 },
});
