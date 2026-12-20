import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  X,
} from "lucide-react-native";
import { friendlyErrorMessage } from "@shared/lib/errors";
import { toMillis, type DateLike } from "@shared/lib/domain/dates";
import { copyToClipboard } from "@/lib/files";
import { OrbLoader } from "@/components/OrbLoader";
import {
  AVATAR_GRADIENTS,
  BADGE_TONES,
  COLORS,
  FONTS,
  GRADIENTS,
  RADIUS,
  SHADOWS,
  type BadgeTone,
} from "@/theme/tokens";

/* ==================== CARD ==================== */
export function Card({
  children,
  style,
  strong = false,
  onPress,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const cardStyle = [
    styles.card,
    strong && styles.cardStrong,
    style,
  ];
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [cardStyle, pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] }]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={cardStyle}>{children}</View>;
}

/* ==================== BUTTON ==================== */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "aqua";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  onPress,
  style,
  fullWidth = false,
  accessibilityLabel,
}: {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}) {
  const isDisabled = disabled || loading;
  const height = size === "sm" ? 36 : size === "lg" ? 50 : size === "icon" ? 40 : 44;
  const padH = size === "sm" ? 16 : size === "lg" ? 26 : size === "icon" ? 0 : 22;
  const fontSize = size === "sm" ? 12 : size === "lg" ? 15.5 : 13.5;

  const textColor =
    variant === "primary" || variant === "danger" || variant === "aqua"
      ? COLORS.white
      : variant === "outline"
        ? COLORS.brand
        : variant === "ghost"
          ? COLORS.slate700
          : COLORS.text;

  const inner = (
    <View style={styles.btnInner}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        leftIcon
      )}
      {size !== "icon" && children !== undefined && children !== null ? (
        <Text
          numberOfLines={1}
          style={[styles.btnText, { fontSize, color: textColor }]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
      {!loading ? rightIcon : null}
    </View>
  );

  const isGradient = variant === "primary" || variant === "aqua" || variant === "danger";
  const gradColors =
    variant === "danger"
      ? GRADIENTS.danger
      : variant === "aqua"
        ? GRADIENTS.aqua
        : GRADIENTS.primary;

  const flatStyle = StyleSheet.flatten(style) || {};
  const hasFlex = flatStyle.flex !== undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          borderRadius: RADIUS.pill,
          opacity: isDisabled ? 0.5 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.97 : 1 }],
          alignSelf: fullWidth ? "stretch" : "flex-start",
          width: size === "icon" ? 40 : fullWidth && !hasFlex ? "100%" : undefined,
        },
        variant === "primary" && SHADOWS.brand,
        style,
      ]}
    >
      {isGradient ? (
        <LinearGradient
          colors={[...gradColors]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[
            styles.btnBase,
            { height, paddingHorizontal: padH, borderRadius: RADIUS.pill },
            variant === "primary" && { borderWidth: 1, borderColor: "rgba(29,78,216,0.65)" },
          ]}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.btnBase,
            {
              height,
              paddingHorizontal: padH,
              borderRadius: RADIUS.pill,
              backgroundColor:
                variant === "ghost"
                  ? "transparent"
                  : variant === "outline"
                    ? "rgba(255,255,255,0.95)"
                    : COLORS.brand50,
              borderWidth: variant === "ghost" ? 0 : variant === "outline" ? 2 : 1.5,
              borderColor:
                variant === "outline"
                  ? "rgba(26,92,255,0.8)"
                  : variant === "secondary"
                    ? COLORS.brand200
                    : "transparent",
            },
          ]}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}

/* ==================== BADGE & STATUS BADGE ==================== */
export function Badge({
  children,
  tone = "blue",
  dot = false,
  style,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = BADGE_TONES[tone];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: t.bg, borderColor: t.border },
        style,
      ]}
    >
      {dot ? <View style={[styles.badgeDot, { backgroundColor: t.border }]} /> : null}
      <Text style={[styles.badgeText, { color: t.text }]} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone; dot?: boolean }> = {
  registration_open: { label: "Registration Open", tone: "green", dot: true },
  ongoing: { label: "Live Now", tone: "green", dot: true },
  judging: { label: "Judging", tone: "violet" },
  ended: { label: "Ended", tone: "gray" },
  completed: { label: "Completed", tone: "gray" },
  upcoming: { label: "Upcoming", tone: "aqua" },
  draft: { label: "Draft", tone: "gray" },
  pending_review: { label: "Pending Review", tone: "amber" },
  more_info_required: { label: "More Info Needed", tone: "amber" },
  payment_pending: { label: "Payment Pending", tone: "amber" },
  rejected: { label: "Rejected", tone: "red" },
  suspended: { label: "Suspended", tone: "red" },
  confirmed: { label: "Confirmed", tone: "green" },
  pending: { label: "Pending", tone: "amber" },
  pending_approval: { label: "Pending Approval", tone: "amber" },
  waitlisted: { label: "Waitlisted", tone: "blue" },
  cancelled: { label: "Cancelled", tone: "gray" },
  checked_in: { label: "Checked In", tone: "green" },
  submitted: { label: "Submitted", tone: "blue" },
  judged: { label: "Judged", tone: "violet" },
  winner: { label: "Winner", tone: "amber" },
  withdrawn: { label: "Withdrawn", tone: "gray" },
  paid: { label: "Paid", tone: "green" },
  captured: { label: "Captured", tone: "green" },
  refunded: { label: "Refunded", tone: "gray" },
  failed: { label: "Failed", tone: "red" },
  verified: { label: "Verified", tone: "green" },
  open: { label: "Open", tone: "amber" },
  resolved: { label: "Resolved", tone: "green" },
  dismissed: { label: "Dismissed", tone: "gray" },
  active: { label: "Active", tone: "green" },
  banned: { label: "Banned", tone: "red" },
  revoked: { label: "Revoked", tone: "red" },
};

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const key = (status || "").toLowerCase();
  const cfg = STATUS_MAP[key] || {
    label: (status || "Unknown").replace(/_/g, " "),
    tone: "gray" as BadgeTone,
  };
  return (
    <Badge tone={cfg.tone} dot={cfg.dot}>
      {label || cfg.label}
    </Badge>
  );
}

/* ==================== AVATAR ==================== */
const AVATAR_SIZES = { xs: 24, sm: 32, md: 40, lg: 48, xl: 64 } as const;

export function Avatar({
  name,
  src,
  size = "md",
}: {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof AVATAR_SIZES;
}) {
  const [imgErr, setImgErr] = useState(false);
  useEffect(() => {
    setImgErr(false);
  }, [src]);
  const px = AVATAR_SIZES[size];
  const label = (name || "B").trim();
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
  const hash = label.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const grad = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];

  if (src && !imgErr) {
    return (
      <Image
        source={{ uri: src }}
        style={{ width: px, height: px, borderRadius: 999, backgroundColor: COLORS.brand50 }}
        contentFit="cover"
        onError={() => setImgErr(true)}
      />
    );
  }

  return (
    <LinearGradient
      colors={[grad[0], grad[1]]}
      style={{
        width: px,
        height: px,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: FONTS.display, color: COLORS.white, fontSize: Math.max(10, px * 0.36) }}>
        {initials || "B"}
      </Text>
    </LinearGradient>
  );
}

/* ==================== STAT CARD ==================== */
const STAT_TONES = {
  blue: { bg: "#EEF4FF", color: "#1565D8" },
  green: { bg: "#ECFDF5", color: "#059669" },
  amber: { bg: "#FFFBEB", color: "#D97706" },
  violet: { bg: "#EEF2FF", color: "#4F46E5" },
  red: { bg: "#FEF2F2", color: "#DC2626" },
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "blue",
  style,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: keyof typeof STAT_TONES;
  style?: StyleProp<ViewStyle>;
}) {
  const t = STAT_TONES[tone];
  return (
    <Card style={[styles.statCard, style]}>
      <View style={styles.statTopRow}>
        <Text style={styles.statLabel} numberOfLines={1}>
          {label}
        </Text>
        {icon ? (
          <View style={[styles.statIconTile, { backgroundColor: t.bg }]}>
            {icon}
          </View>
        ) : null}
      </View>
      <Text style={styles.statValue} numberOfLines={1}>
        {typeof value === "number" ? value.toLocaleString("en-IN") : value}
      </Text>
      {hint ? (
        <Text style={styles.statHint} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </Card>
  );
}

/* ==================== PAGE HEADER ==================== */
export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  style,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pageHeader, style]}>
      <View style={styles.pageHeaderTop}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <Text style={styles.pageTitle}>{title}</Text>
            {badge}
          </View>
          {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {actions ? <View style={styles.pageActions}>{actions}</View> : null}
    </View>
  );
}

/* ==================== COUNTDOWN ==================== */
export function Countdown({ target, compact = false }: { target: DateLike; compact?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const ms = toMillis(target);
  if (!ms) return null;
  const diff = Math.max(0, ms - now);
  if (diff === 0) {
    return (
      <Text style={[styles.countdownInline, { color: COLORS.textMuted }]}>Closed</Text>
    );
  }
  const days = Math.floor(diff / 86_400_000);
  const hrs = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);

  if (compact) {
    return (
      <Text style={styles.countdownInline}>
        {days}d {hrs}h {mins}m left
      </Text>
    );
  }

  return (
    <View style={styles.countdownGrid}>
      {[
        { v: days, l: "DAYS" },
        { v: hrs, l: "HRS" },
        { v: mins, l: "MIN" },
      ].map((b) => (
        <View key={b.l} style={styles.countdownBlock}>
          <Text style={styles.countdownVal}>{String(b.v).padStart(2, "0")}</Text>
          <Text style={styles.countdownLbl}>{b.l}</Text>
        </View>
      ))}
    </View>
  );
}

/* ==================== TABS ==================== */
export interface TabItem<K extends string = string> {
  key: K;
  label: string;
  badge?: string | number;
}

export function Tabs<K extends string>({
  items,
  value,
  onChange,
  variant = "pill",
  style,
}: {
  items: TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  variant?: "pill" | "underline";
  style?: StyleProp<ViewStyle>;
}) {
  if (variant === "underline") {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[{ borderBottomWidth: 2, borderBottomColor: COLORS.border }, style]}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 2 }}
      >
        {items.map((item) => {
          const active = item.key === value;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              style={[
                styles.tabUnderline,
                active && { borderBottomColor: COLORS.brand },
              ]}
            >
              <Text style={[styles.tabUnderlineText, active && { color: COLORS.brand, fontFamily: FONTS.bodyBold }]}>
                {item.label}
              </Text>
              {item.badge !== undefined ? (
                <View style={[styles.tabBadge, active && { backgroundColor: COLORS.brand50 }]}>
                  <Text style={[styles.tabBadgeText, active && { color: COLORS.brand }]}>
                    {item.badge}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <LinearGradient
      colors={[...GRADIENTS.tabsBg]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={[styles.tabsPillWrap, style]}
    >
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6, alignItems: "center" }}
      >
        {items.map((item) => {
          const active = item.key === value;
          return (
            <Pressable key={item.key} onPress={() => onChange(item.key)}>
              {active ? (
                <LinearGradient
                  colors={[...GRADIENTS.primary]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.tabPillActive}
                >
                  <Text style={styles.tabPillActiveText}>{item.label}</Text>
                  {item.badge !== undefined ? (
                    <View style={styles.tabBadgeActive}>
                      <Text style={styles.tabBadgeActiveText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </LinearGradient>
              ) : (
                <View style={styles.tabPillInactive}>
                  <Text style={styles.tabPillInactiveText}>{item.label}</Text>
                  {item.badge !== undefined ? (
                    <View style={styles.tabBadge}>
                      <Text style={styles.tabBadgeText}>{item.badge}</Text>
                    </View>
                  ) : null}
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </LinearGradient>
  );
}

/* ==================== FORM FIELDS ==================== */
export function Field({
  label,
  required = false,
  error,
  hint,
  children,
  style,
}: {
  label: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={{ color: COLORS.red }}> *</Text> : null}
      </Text>
      {children}
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Input({
  style,
  error = false,
  leftIcon,
  rightIcon,
  ...rest
}: TextInputProps & {
  error?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}) {
  return (
    <View style={[styles.inputWrap, error && styles.inputErrorWrap, rest.editable === false && styles.inputDisabled]}>
      {leftIcon ? <View style={{ marginRight: 8 }}>{leftIcon}</View> : null}
      <TextInput
        placeholderTextColor={COLORS.textSubtle}
        underlineColorAndroid="transparent"
        style={[styles.inputText, style]}
        {...rest}
      />
      {rightIcon ? <View style={{ marginLeft: 8 }}>{rightIcon}</View> : null}
    </View>
  );
}

export function Textarea({
  style,
  error = false,
  rows = 4,
  ...rest
}: TextInputProps & { error?: boolean; rows?: number }) {
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholderTextColor={COLORS.textSubtle}
      style={[
        styles.textarea,
        { minHeight: Math.max(96, rows * 22) },
        error && styles.inputErrorWrap,
        style,
      ]}
      {...rest}
    />
  );
}

export function SwitchRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.switchLabel}>{label}</Text>
        {description ? <Text style={styles.switchDesc}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: COLORS.border, true: COLORS.brand200 }}
        thumbColor={value ? COLORS.brand : "#F8FAFC"}
      />
    </View>
  );
}

export function SelectPicker({
  value,
  options,
  placeholder = "Select option",
  onChange,
  title = "Choose an option",
}: {
  value: string;
  options: { label: string; value: string }[];
  placeholder?: string;
  onChange: (val: string) => void;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={styles.selectTrigger}>
        <Text
          numberOfLines={1}
          style={[styles.selectText, !current && { color: COLORS.textSubtle }]}
        >
          {current ? current.label : placeholder}
        </Text>
        <ChevronDown size={16} color={COLORS.textSecondary} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ gap: 6 }}>
          {options.map((o) => {
            const active = o.value === value;
            return (
              <Pressable
                key={o.value}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={[styles.selectOption, active && { backgroundColor: COLORS.brand50, borderColor: COLORS.brand200 }]}
              >
                <Text style={[styles.selectOptionText, active && { color: COLORS.brand, fontFamily: FONTS.bodyBold }]}>
                  {o.label}
                </Text>
                {active ? <Check size={16} color={COLORS.brand} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

/* ==================== COPY BUTTON ==================== */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Pressable
      onPress={async () => {
        const ok = await copyToClipboard(text);
        if (ok) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }
      }}
      style={styles.copyBtn}
    >
      {copied ? (
        <Check size={13} color={COLORS.emeraldText} />
      ) : (
        <Copy size={13} color={COLORS.brand} />
      )}
      <Text style={[styles.copyBtnText, copied && { color: COLORS.emeraldText }]}>
        {copied ? "Copied" : label}
      </Text>
    </Pressable>
  );
}

/* ==================== STATES ==================== */
export function CardSkeleton({ label }: { label?: string }) {
  return (
    <View style={styles.skeletonCard}>
      <OrbLoader size="sm" label={label} />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card style={styles.emptyCard}>
      {icon ? <View style={styles.emptyIconTile}>{icon}</View> : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDesc}>{description}</Text> : null}
      {action ? <View style={{ marginTop: 8 }}>{action}</View> : null}
    </Card>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.errorCard}>
      <AlertCircle size={22} color={COLORS.red} />
      <Text style={styles.errorText}>{friendlyErrorMessage(error)}</Text>
      {onRetry ? (
        <Button variant="secondary" size="sm" onPress={onRetry}>
          Try Again
        </Button>
      ) : null}
    </View>
  );
}

/* ==================== MODAL & BOTTOM SHEET ==================== */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <RNModal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.sheetRoot}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheetContainer, { paddingBottom: footer ? 0 : Math.max(insets.bottom, 12) }]}>
          <View style={styles.grabHandle} />
          {title ? (
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <Pressable hitSlop={10} onPress={onClose} accessibilityLabel="Close" style={styles.sheetClose}>
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
          ) : null}
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? (
            <View style={[styles.sheetFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button variant="secondary" onPress={onClose} style={{ flex: 1 }} fullWidth>
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onPress={onConfirm}
            loading={loading}
            style={{ flex: 1 }}
            fullWidth
          >
            {confirmLabel}
          </Button>
        </View>
      }
    >
      <View style={{ gap: 12 }}>
        {description ? <Text style={styles.confirmDesc}>{description}</Text> : null}
        {children}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.cardBorder,
    borderRadius: RADIUS.card,
    overflow: "hidden",
    ...SHADOWS.card,
  },
  cardStrong: {
    borderColor: COLORS.brand,
  },
  btnBase: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  btnText: {
    fontFamily: FONTS.bodyBold,
    letterSpacing: -0.1,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  badgeText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  statCard: {
    padding: 16,
    gap: 4,
  },
  statTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statLabel: {
    flex: 1,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.slate700,
  },
  statIconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontFamily: FONTS.stats,
    fontSize: 24,
    color: COLORS.text,
    fontVariant: ["tabular-nums"],
  },
  statHint: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  pageHeader: {
    gap: 10,
    marginBottom: 14,
  },
  pageHeaderTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 23,
    lineHeight: 29,
    color: COLORS.heading,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  pageActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  countdownInline: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.brand,
  },
  countdownGrid: {
    flexDirection: "row",
    gap: 8,
  },
  countdownBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(238,244,255,0.85)",
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: "rgba(21,101,216,0.35)",
    paddingVertical: 8,
  },
  countdownVal: {
    fontFamily: FONTS.stats,
    fontSize: 18,
    color: COLORS.brand,
    fontVariant: ["tabular-nums"],
  },
  countdownLbl: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  tabsPillWrap: {
    borderWidth: 1.5,
    borderColor: "rgba(179,209,255,0.85)",
    borderRadius: RADIUS.pill,
    padding: 5,
  },
  tabPillActive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
  },
  tabPillActiveText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    color: COLORS.white,
  },
  tabPillInactive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
  },
  tabPillInactiveText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12.5,
    color: COLORS.slate700,
  },
  tabUnderline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -2,
  },
  tabUnderlineText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  tabBadge: {
    backgroundColor: COLORS.surface3,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tabBadgeText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    color: COLORS.slate700,
  },
  tabBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tabBadgeActiveText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    color: COLORS.white,
  },
  fieldLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    color: COLORS.text,
  },
  fieldError: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.red,
  },
  fieldHint: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.input,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.cardBorder,
  },
  inputErrorWrap: {
    borderColor: COLORS.red,
  },
  inputDisabled: {
    backgroundColor: COLORS.bgApp,
    opacity: 0.75,
  },
  inputText: {
    flex: 1,
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
    color: COLORS.text,
    paddingVertical: 8,
  },
  textarea: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.cardBorder,
    fontFamily: FONTS.bodySemi,
    fontSize: 13.5,
    color: COLORS.text,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  switchLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.text,
  },
  switchDesc: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  selectTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.input,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.cardBorder,
  },
  selectText: {
    flex: 1,
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
    color: COLORS.text,
    marginRight: 8,
  },
  selectOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  selectOptionText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13.5,
    color: COLORS.text,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.brand50,
    borderWidth: 1,
    borderColor: COLORS.brand200,
  },
  copyBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: COLORS.brand,
  },
  skeletonCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    borderWidth: 1.5,
    borderColor: COLORS.borderSoft,
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCard: {
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyIconTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.brand50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: FONTS.display,
    fontSize: 16,
    color: COLORS.heading,
    textAlign: "center",
  },
  emptyDesc: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
  errorCard: {
    backgroundColor: COLORS.redBg,
    borderWidth: 1.5,
    borderColor: COLORS.redBorder,
    borderRadius: RADIUS.card,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  errorText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: COLORS.redText,
    textAlign: "center",
  },
  sheetRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.backdrop,
  },
  sheetContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    maxHeight: "90%",
    paddingTop: 8,
  },
  grabHandle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: 99,
    backgroundColor: COLORS.borderHover,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: {
    fontFamily: FONTS.display,
    fontSize: 17,
    color: COLORS.heading,
    flex: 1,
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 99,
    backgroundColor: COLORS.surface3,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bgApp,
  },
  confirmDesc: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});
