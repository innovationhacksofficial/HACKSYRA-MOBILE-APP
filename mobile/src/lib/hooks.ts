import { collection, doc, limit, orderBy, query, where } from "firebase/firestore";
import { COLLECTIONS, DOCS } from "@shared/lib/firebase/collections";
import type { Hackathon, Notification, PlatformSettings, PlatformStats as SharedPlatformStats } from "@shared/types";
import { clientDb, firebaseReady } from "@/lib/firebase";
import { useLiveDoc, useLiveQuery } from "@/lib/live";

// Always share canonical Firestore field names with Web (`stats/platform`) so counts stay 100% synced!
export interface PlatformStats extends Partial<SharedPlatformStats> {
  pendingReviews?: number;
  openReports?: number;
}

export function usePlatformStats() {
  return useLiveDoc<PlatformStats>(
    ["platform-stats"],
    firebaseReady() ? () => doc(clientDb(), COLLECTIONS.STATS, DOCS.PLATFORM_STATS) : null
  );
}

export function usePlatformSettings() {
  return useLiveDoc<PlatformSettings>(
    ["platform-settings"],
    firebaseReady()
      ? () => doc(clientDb(), COLLECTIONS.PLATFORM_SETTINGS, DOCS.PLATFORM_SETTINGS)
      : null
  );
}

export function useListedHackathons(opts?: { limit?: number; sort?: "startDate" | "createdAt" }) {
  const max = opts?.limit ?? 36;
  return useLiveQuery<Hackathon>(
    ["listed-hackathons", max, opts?.sort ?? "startDate"],
    firebaseReady()
      ? () =>
          query(
            collection(clientDb(), COLLECTIONS.HACKATHONS),
            where("isListed", "==", true),
            limit(max)
          )
      : null
  );
}

export function useHackathon(id?: string | null) {
  return useLiveDoc<Hackathon>(
    ["hackathon", id ?? null],
    id && firebaseReady() ? () => doc(clientDb(), COLLECTIONS.HACKATHONS, id) : null
  );
}

export function useHackathonBySlug(slug?: string | null) {
  const res = useLiveQuery<Hackathon>(
    ["hackathon-slug", slug ?? null],
    slug && firebaseReady()
      ? () =>
          query(
            collection(clientDb(), COLLECTIONS.HACKATHONS),
            where("slug", "==", slug),
            limit(1)
          )
      : null
  );
  return {
    data: res.data?.[0] ?? null,
    isLoading: res.isLoading,
    error: res.error,
  };
}

export function useMyHackathons(uid?: string | null, isSuperAdmin = false) {
  return useLiveQuery<Hackathon>(
    ["my-hackathons", uid ?? null, isSuperAdmin],
    uid && firebaseReady()
      ? () =>
          isSuperAdmin
            ? query(
                collection(clientDb(), COLLECTIONS.HACKATHONS),
                orderBy("updatedAt", "desc"),
                limit(100)
              )
            : query(
                collection(clientDb(), COLLECTIONS.HACKATHONS),
                where("organizerId", "==", uid),
                limit(100)
              )
      : null
  );
}

export function useNotifications(uid?: string | null, max = 20) {
  return useLiveQuery<Notification>(
    ["notifications", uid ?? null, max],
    uid && firebaseReady()
      ? () =>
          query(
            collection(clientDb(), COLLECTIONS.NOTIFICATIONS),
            where("userId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(max)
          )
      : null
  );
}
