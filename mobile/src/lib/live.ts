import { useEffect, useState } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  onSnapshot,
  type DocumentData,
  type DocumentReference,
  type Query,
} from "firebase/firestore";
import { friendlyErrorMessage } from "@shared/lib/errors";

export interface LiveState<T> {
  data: T | undefined;
  isLoading: boolean;
  error: string | null;
}

/**
 * Real-time Firestore collection hook for React Native Expo.
 * Mirrors web src/lib/data/live.ts with lightweight cache priming via TanStack Query.
 */
export function useLiveQuery<T = DocumentData>(
  queryKey: QueryKey,
  buildQuery: (() => Query<DocumentData> | null) | null,
  opts?: { enabled?: boolean }
): LiveState<T[]> {
  const enabled = (opts?.enabled ?? true) && Boolean(buildQuery);
  const queryClient = useQueryClient();
  const cached = queryClient.getQueryData<T[]>(queryKey);
  const [data, setData] = useState<T[] | undefined>(cached);
  const [isLoading, setIsLoading] = useState<boolean>(enabled && cached === undefined);
  const [error, setError] = useState<string | null>(null);

  const keyHash = JSON.stringify(queryKey);

  useEffect(() => {
    if (!enabled || !buildQuery) {
      setIsLoading(false);
      return;
    }

    let q: Query<DocumentData> | null = null;
    try {
      q = buildQuery();
    } catch (err) {
      setError(friendlyErrorMessage(err));
      setIsLoading(false);
      return;
    }
    if (!q) {
      setIsLoading(false);
      return;
    }

    setError(null);
    const prev = queryClient.getQueryData<T[]>(queryKey);
    if (prev !== undefined) {
      setData(prev);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
        setData(rows);
        queryClient.setQueryData(queryKey, rows);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        setError(friendlyErrorMessage(err));
        setIsLoading(false);
      }
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyHash, enabled]);

  return { data, isLoading, error };
}

/**
 * Real-time Firestore single document hook for React Native Expo.
 */
export function useLiveDoc<T = DocumentData>(
  queryKey: QueryKey,
  buildRef: (() => DocumentReference<DocumentData> | null) | null,
  opts?: { enabled?: boolean }
): LiveState<T | null> {
  const enabled = (opts?.enabled ?? true) && Boolean(buildRef);
  const queryClient = useQueryClient();
  const cached = queryClient.getQueryData<T | null>(queryKey);
  const [data, setData] = useState<T | null | undefined>(cached);
  const [isLoading, setIsLoading] = useState<boolean>(enabled && cached === undefined);
  const [error, setError] = useState<string | null>(null);

  const keyHash = JSON.stringify(queryKey);

  useEffect(() => {
    if (!enabled || !buildRef) {
      setIsLoading(false);
      return;
    }

    let ref: DocumentReference<DocumentData> | null = null;
    try {
      ref = buildRef();
    } catch (err) {
      setError(friendlyErrorMessage(err));
      setIsLoading(false);
      return;
    }
    if (!ref) {
      setIsLoading(false);
      return;
    }

    setError(null);
    const prev = queryClient.getQueryData<T | null>(queryKey);
    if (prev !== undefined) {
      setData(prev);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    const unsub = onSnapshot(
      ref,
      (snap) => {
        const val = snap.exists()
          ? ({ id: snap.id, ...(snap.data() as Record<string, unknown>) } as T)
          : null;
        setData(val);
        queryClient.setQueryData(queryKey, val);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        setError(friendlyErrorMessage(err));
        setIsLoading(false);
      }
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyHash, enabled]);

  return { data, isLoading, error };
}
