import type { SaleRecord } from "../../types";

export type SalesStatusFilter = "all" | "completed" | "voided" | "refunded";

export function netTotal(sale: SaleRecord): number {
  return Math.max(0, sale.total - Math.min(sale.refundedAmount, sale.total));
}

export function isRefunded(sale: SaleRecord): boolean {
  return (sale.refundedAmount ?? 0) > 0.005;
}

export function isFullyRefunded(sale: SaleRecord): boolean {
  return isRefunded(sale) && sale.total - sale.refundedAmount <= 0.005;
}

export function displayStatus(sale: SaleRecord): "completed" | "voided" | "refunded" {
  if (sale.status === "voided") return "voided";
  if (isRefunded(sale)) return "refunded";
  return "completed";
}

export function matchesStatusFilter(sale: SaleRecord, filter: SalesStatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "voided") return sale.status === "voided";
  if (filter === "completed") return sale.status === "completed" && !isRefunded(sale);
  if (filter === "refunded") return sale.status !== "voided" && isRefunded(sale);
  return true;
}

export function avatarHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function parseSaleDate(raw: string): Date | null {
  const d = new Date(raw + (raw.includes("T") ? "" : "Z"));
  return isNaN(d.getTime()) ? null : d;
}

export function fmtDate(raw: string, locale: string): string {
  const d = parseSaleDate(raw);
  if (!d) return raw;
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(d);
}
export function fmtTime(raw: string, locale: string): string {
  const d = parseSaleDate(raw);
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(d);
}
