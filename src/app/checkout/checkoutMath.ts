import type { CartItem } from "../../types";

export type DiscountType = "fixed" | "percent";

/** Three-decimal bare amount, matching the checkout reference. */
export function fmtAmount(n: number): string {
  return (Number.isFinite(n) ? n : 0).toFixed(3);
}

/** Product price including its tax rate, as displayed on tiles and lines. */
export function sellWithTax(price: number, taxRate: number | null): number {
  return price * (1 + (taxRate ?? 0) / 100);
}

/** Two-letter monogram for a product tile (Unicode-aware for Arabic names). */
export function productInitials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}

/** Stable pastel hue for a product tile monogram. */
export function productHue(seed: number | string): number {
  let hash = 0;
  const text = String(seed);
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 360;
  }
  return hash;
}

export type StockKind = "out" | "low" | "normal";

export function stockKind(stock: number, reorderLevel = 10): StockKind {
  if (stock <= 0) return "out";
  if (stock <= reorderLevel) return "low";
  return "normal";
}

/**
 * Quick cash amounts: exact amount plus rounded-up notes (5, 10, 50, 100),
 * capped at 5 buttons, matching the reference payment numpad.
 */
export function quickCashAmounts(due: number): number[] {
  if (due <= 0) return [];
  const amounts: number[] = [due];
  for (const step of [5, 10, 50, 100]) {
    const value = Math.ceil(due / step) * step;
    if (value > due + 0.0005 && !amounts.includes(value)) amounts.push(value);
  }
  return amounts.slice(0, 5);
}

/** Cap an order discount to the cart subtotal (same rule as `useCartStore`). */
export function cappedOrderDiscount(
  type: DiscountType,
  value: number,
  subtotal: number,
): number {
  if (value <= 0 || !subtotal) return 0;
  return Math.min(subtotal, type === "percent" ? (subtotal * value) / 100 : value);
}

export interface TicketTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  itemCount: number;
}

/**
 * Mirrors `useCartStore` totals without mutating the store: tax is evaluated
 * per line from `(price - discount) * qty * taxRate / 100`, order discount is
 * capped to the subtotal, and there are no per-line discounts in focus mode.
 */
export function calcTicketTotals(
  items: CartItem[],
  discountType: DiscountType = "fixed",
  discountValue = 0,
): TicketTotals {
  let subtotal = 0;
  let itemDiscount = 0;
  let itemCount = 0;
  let tax = 0;

  for (const item of items) {
    subtotal += item.price * item.qty;
    itemDiscount += item.discount * item.qty;
    itemCount += item.qty;
    tax +=
      Math.max(0, item.price - item.discount) *
      item.qty *
      (item.taxRate ?? 0) /
      100;
  }

  const discount = cappedOrderDiscount(discountType, discountValue, subtotal);
  return {
    subtotal,
    discount,
    tax: Math.max(0, tax),
    total: Math.max(0, subtotal - itemDiscount - discount + Math.max(0, tax)),
    itemCount,
  };
}

/** Cash tendered minus amount due (positive = change, negative = shortfall). */
export function cashBalance(cashReceived: number, due: number): number {
  return cashReceived - due;
}

/** True when the user may apply a discount of `amount` (admin = unlimited). */
export function discountAllowed(
  amount: number,
  canUnlimitedDiscount: boolean,
  threshold: number,
): boolean {
  return canUnlimitedDiscount || amount <= threshold;
}
