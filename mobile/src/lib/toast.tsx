import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";

type ToastKind = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  message?: string;
}

const listeners = new Set<(items: ToastItem[]) => void>();
let itemsState: ToastItem[] = [];

function emit() {
  listeners.forEach((fn) => fn(itemsState));
}

export function pushToast(kind: ToastKind, title: string, message?: string) {
  const safeTitle = kind === "error" ? friendlyErrorMessage(title, title) : title;
  const safeMsg = kind === "error" && message ? friendlyErrorMessage(message, message) : message;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  itemsState = [{ id, kind, title: safeTitle, message: safeMsg }, ...itemsState].slice(0, 4);
  emit();
  setTimeout(() => {
    itemsState = itemsState.filter((t) => t.id !== id);
    emit();
  }, 4200);
}

export function useToast() {
  return {
    success: (title: string, message?: string) => pushToast("success", title, message),
    error: (title: string, message?: string) => pushToast("error", title, message),
    info: (title: string, message?: string) => pushToast("info", title, message),
    warning: (title: string, message?: string) => pushToast("warning", title, message),
  };
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>(itemsState);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 74 }]}
    >
      {items.map((item) => {
        const iconColor =
          item.kind === "success"
            ? COLORS.emerald
            : item.kind === "error"
              ? COLORS.red
              : item.kind === "warning"
                ? COLORS.amber
                : COLORS.brand;
        const borderColor =
          item.kind === "success"
            ? "#A7F3D0"
            : item.kind === "error"
              ? "#FECACA"
              : item.kind === "warning"
                ? "#FDE68A"
                : COLORS.brand200;
        const Icon =
          item.kind === "success"
            ? CheckCircle2
            : item.kind === "error"
              ? AlertCircle
              : item.kind === "warning"
                ? AlertTriangle
                : Info;

        return (
          <View key={item.id} style={[styles.toast, { borderColor }]}>
            <Icon size={18} color={iconColor} />
            <View style={styles.textCol}>
              <Text style={styles.title}>{item.title}</Text>
              {item.message ? <Text style={styles.message}>{item.message}</Text> : null}
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => {
                itemsState = itemsState.filter((t) => t.id !== item.id);
                emit();
              }}
            >
              <X size={16} color={COLORS.textSubtle} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 12,
    right: 12,
    gap: 8,
    zIndex: 1000,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...SHADOWS.card,
  },
  textCol: { flex: 1, gap: 1 },
  title: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.text },
  message: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
});
