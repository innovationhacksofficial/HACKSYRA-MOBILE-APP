import { formatInZone, type DateLike } from "@shared/lib/domain/dates";
import { formatMoney } from "@shared/lib/domain/money";

export function formatDate(v: DateLike, timeZone?: string): string {
  return formatInZone(v, timeZone, { dateStyle: "medium" });
}

export function formatPaise(minor: number, currency = "INR", compact = false): string {
  return formatMoney(minor, currency, compact ? { compact: true } : undefined);
}
