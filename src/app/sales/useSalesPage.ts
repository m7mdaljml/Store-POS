import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "vue-i18n";
import { useAuth } from "../../composables/useAuth";
import { useToast } from "../../composables/useToast";
import { PAGE_SIZE, type Paged } from "../../composables/usePagedList";
import { useSettingsStore } from "../../stores/settings";
import { buildReceiptHtml, printReceipt } from "../../lib/receipt";
import type { RefundableItem, RefundableSale, SaleReceipt, SaleRecord } from "../../types";
import { displayStatus, isFullyRefunded, isRefunded, matchesStatusFilter, netTotal, type SalesStatusFilter } from "./salesUtils";

/** Backend caps list_sales at 500 rows; used for derived refund filters. */
const DERIVED_FETCH_LIMIT = 500;

export function useSalesPage() {
  const auth = useAuth();
  const toast = useToast();
  const settings = useSettingsStore();
  const { t, locale } = useI18n();

  const search = ref("");
  const filter = ref<SalesStatusFilter>("all");
  const updatedAt = ref(new Date());
  const printingId = ref<number | null>(null);
  const loadError = ref<string | null>(null);

  const rows = ref<SaleRecord[]>([]);
  const counts = ref({ all: 0, completed: 0, voided: 0, refunded: 0 });
  const loading = ref(false);
  const page = ref(1);
  const totalItems = ref(0);
  const size = computed(() => {
    const n = Number(settings.pageSize) > 0 ? Math.floor(Number(settings.pageSize)) : PAGE_SIZE;
    return n;
  });

  // Drawer
  const selectedSale = ref<SaleRecord | null>(null);
  const receipt = ref<SaleReceipt | null>(null);
  const receiptLoading = ref(false);
  const receiptError = ref<string | null>(null);
  const drawerOpen = computed(() => selectedSale.value != null);

  // Void dialog
  const voidTarget = ref<SaleRecord | null>(null);
  const voidReason = ref("");
  const voidError = ref("");
  const voiding = ref(false);

  // Refund dialog
  const refundTarget = ref<SaleRecord | null>(null);
  const refundData = ref<RefundableSale | null>(null);
  const refundQtys = ref<Record<number, number>>({});
  const refundMethod = ref<"cash" | "card" | "credit">("cash");
  const refundReason = ref("");
  const refundError = ref("");
  const loadingRefund = ref(false);
  const refunding = ref(false);

  const canVoidPermission = computed(() => auth.can("sales.void"));

  let seq = 0;
  let countsSeq = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  /** "completed" (excluding refunded) and "refunded" are derived filters:
   * refunded sales keep stored status "completed" with refundedAmount > 0.
   * Fetch the completed set and filter/slice it locally. All other filters
   * use exact server-side pagination. */
  const isDerivedFilter = computed(() => filter.value === "completed" || filter.value === "refunded");

  async function fetchCounts(): Promise<void> {
    const cid = ++countsSeq;
    try {
      const q = search.value.trim() || null;
      const res = await invoke<{ all: number; completed: number; voided: number; refunded: number }>(
        "get_sales_counts",
        { input: { search: q } },
      );
      if (cid === countsSeq) counts.value = res;
    } catch {
      // Keep previous counts on transient count failure; list load surfaces errors.
    }
  }

  async function fetchList(refreshCounts = true): Promise<void> {
    const id = ++seq;
    loading.value = true;
    loadError.value = null;
    if (refreshCounts) void fetchCounts();
    try {
      const q = search.value.trim() || null;
      if (isDerivedFilter.value) {
        const res = await invoke<Paged<SaleRecord>>("list_sales", {
          input: { status: "completed", search: q, limit: DERIVED_FETCH_LIMIT, offset: 0 },
        });
        if (id !== seq) return;
        const filtered = res.items.filter((s) => matchesStatusFilter(s, filter.value));
        const total = filtered.length;
        const start = (page.value - 1) * size.value;
        if (total > 0 && start >= total) {
          page.value = Math.max(1, Math.ceil(total / size.value));
          await fetchList(false);
          return;
        }
        rows.value = filtered.slice(start, start + size.value);
        totalItems.value = total;
      } else {
        const res = await invoke<Paged<SaleRecord>>("list_sales", {
          input: {
            status: filter.value === "voided" ? "voided" : null,
            search: q,
            limit: size.value,
            offset: (page.value - 1) * size.value,
          },
        });
        if (id !== seq) return;
        if (!res.items.length && page.value > 1 && res.total > 0) {
          page.value = Math.max(1, Math.min(page.value - 1, Math.ceil(res.total / size.value)));
          await fetchList(false);
          return;
        }
        rows.value = res.items;
        totalItems.value = res.total;
      }
    } catch (e) {
      if (id === seq) {
        loadError.value = String(e);
        toast.error(String(e));
      }
    } finally {
      if (id === seq) loading.value = false;
    }
  }

  const sales = computed(() => rows.value);

  const hasActiveFilters = computed(() => filter.value !== "all" || search.value.trim().length > 0);

  async function reload() {
    await fetchList(true);
    updatedAt.value = new Date();
  }

  async function goToPage(n: number) {
    if (loading.value || n < 1) return;
    const totalPages = Math.max(1, Math.ceil(totalItems.value / size.value));
    const target = Math.max(1, Math.min(n, totalPages));
    if (target === page.value) return;
    page.value = target;
    await fetchList(false);
  }

  /** Number-only amount (3 decimals); the currency code is rendered beside it. */
  function fmt(n: number): string {
    return (Number.isFinite(n) ? n : 0).toFixed(3);
  }
  function fmtUpdated(): string {
    return new Intl.DateTimeFormat(locale.value, { hour: "numeric", minute: "2-digit" }).format(updatedAt.value);
  }

  function canRefundSale(sale: SaleRecord): boolean {
    return canVoidPermission.value && sale.status === "completed" && !isFullyRefunded(sale) && netTotal(sale) > 0.005;
  }
  function canVoidSale(sale: SaleRecord): boolean {
    return canVoidPermission.value && sale.status === "completed";
  }

  async function openDrawer(sale: SaleRecord) {
    selectedSale.value = sale;
    receipt.value = null;
    receiptError.value = null;
    receiptLoading.value = true;
    try {
      receipt.value = await invoke<SaleReceipt>("get_sale_receipt", { input: { saleId: sale.id } });
    } catch (e) {
      receiptError.value = String(e);
    } finally {
      receiptLoading.value = false;
    }
  }
  function closeDrawer() {
    selectedSale.value = null;
    receipt.value = null;
    receiptError.value = null;
  }

  async function reprintReceipt(sale: SaleRecord) {
    printingId.value = sale.id;
    try {
      const r = await invoke<SaleReceipt>("get_sale_receipt", { input: { saleId: sale.id } });
      await printReceipt(buildReceiptHtml(r));
      toast.success(t("sales.receiptSent"));
    } catch (e) {
      toast.error(t("sales.printingFailed", { error: String(e) }));
    } finally {
      printingId.value = null;
    }
  }

  function openVoidModal(sale: SaleRecord) {
    if (!canVoidSale(sale)) return;
    voidTarget.value = sale;
    voidReason.value = "";
    voidError.value = "";
  }
  function closeVoid() {
    if (voiding.value) return;
    voidTarget.value = null;
    voidReason.value = "";
    voidError.value = "";
  }
  const canSubmitVoid = computed(() => !!voidTarget.value && !voiding.value);

  async function confirmVoid() {
    const target = voidTarget.value;
    if (!target || voiding.value) return;

    voiding.value = true;
    voidError.value = "";
    const reason = voidReason.value.trim() || null;
    try {
      await invoke("void_sale", {
        input: { saleId: target.id, reason, userId: auth.user?.id ?? null },
      });
      const saleNo = target.saleNo;
      const row = rows.value.find((s) => s.id === target.id);
      if (row) { row.status = "voided"; row.voidReason = reason; }
      if (selectedSale.value?.id === target.id) {
        selectedSale.value = { ...selectedSale.value, status: "voided", voidReason: reason };
      }
      toast.success(t("sales.voidSuccessToast", { saleNo }));
      voidTarget.value = null;
      voidReason.value = "";
      if (filter.value === "completed" || filter.value === "refunded") {
        await reload();
      } else {
        await fetchCounts();
      }
    } catch (e) {
      voidError.value = String(e);
    } finally {
      voiding.value = false;
    }
  }

  function remaining(item: RefundableItem): number {
    return Math.max(0, item.qty - item.refundedQty);
  }
  const canSubmitRefund = computed(
    () => !refunding.value && !loadingRefund.value && Object.values(refundQtys.value).some((q) => q > 0),
  );
  const refundEstimate = computed(() => {
    const data = refundData.value;
    if (!data || !data.items.length) return 0;
    const netAll = data.items.reduce((sum, i) => sum + (i.price - i.discount) * i.qty, 0);
    if (netAll <= 0) return 0;
    const ratio = data.total / netAll;
    let allRemaining = true;
    let net = 0;
    for (const item of data.items) {
      const rem = remaining(item);
      const q = Math.min(Math.max(refundQtys.value[item.saleItemId] ?? 0, 0), rem);
      if (rem - q > 0.005) allRemaining = false;
      net += (item.price - item.discount) * q;
    }
    if (net <= 0) return 0;
    if (allRemaining) return Math.max(0, data.total - data.refundedAmount);
    return Math.round(net * ratio * 100) / 100;
  });

  async function openRefund(sale: SaleRecord) {
    if (!canVoidPermission.value || sale.status !== "completed") return;
    refundTarget.value = sale;
    refundData.value = null;
    refundQtys.value = {};
    refundMethod.value = "cash";
    refundReason.value = "";
    refundError.value = "";
    loadingRefund.value = true;
    try {
      const data = await invoke<RefundableSale>("get_sale_for_refund", { saleId: sale.id });
      if (data.fullyRefunded) {
        toast.info(t("sales.nothingToRefund"));
        refundTarget.value = null;
        return;
      }
      for (const item of data.items) refundQtys.value[item.saleItemId] = 0;
      refundData.value = data;
    } catch (e) {
      toast.error(String(e));
      refundTarget.value = null;
    } finally {
      loadingRefund.value = false;
    }
  }
  function closeRefund() {
    if (refunding.value) return;
    refundTarget.value = null;
    refundData.value = null;
    refundQtys.value = {};
    refundError.value = "";
  }
  function fillAllRefund() {
    const data = refundData.value;
    if (!data) return;
    for (const item of data.items) refundQtys.value[item.saleItemId] = remaining(item);
  }
  function setRefundQty(saleItemId: number, value: number) {
    const data = refundData.value;
    const item = data?.items.find((i) => i.saleItemId === saleItemId);
    if (!item) return;
    const rem = remaining(item);
    const next = Number.isFinite(value) ? value : 0;
    refundQtys.value[saleItemId] = Math.max(0, Math.min(rem, Math.round(next * 1000) / 1000));
  }
  async function confirmRefund() {
    const data = refundData.value;
    if (!data) return;
    const items = Object.entries(refundQtys.value)
      .map(([id, qty]) => ({ saleItemId: Number(id), qty }))
      .filter((x) => x.qty > 0);
    if (!items.length) return;
    refunding.value = true;
    refundError.value = "";
    try {
      const result = await invoke<{ refundNo: string; amount: number }>("refund_sale", {
        input: { saleId: data.saleId, items, method: refundMethod.value, reason: refundReason.value.trim() || null, userId: auth.user?.id ?? null },
      });
      const row = rows.value.find((s) => s.id === data.saleId);
      if (row) row.refundedAmount = Math.min(row.total, (row.refundedAmount ?? 0) + result.amount);
      if (selectedSale.value?.id === data.saleId) {
        selectedSale.value = { ...selectedSale.value, refundedAmount: Math.min(selectedSale.value.total, (selectedSale.value.refundedAmount ?? 0) + result.amount) };
      }
      toast.success(t("sales.saleRefunded", { no: result.refundNo, amount: fmt(result.amount) }));
      refundTarget.value = null;
      await reload();
      if (selectedSale.value) await openDrawer(selectedSale.value);
    } catch (e) {
      refundError.value = String(e);
    } finally {
      refunding.value = false;
    }
  }

  function onGlobalKeydown(e: KeyboardEvent) {
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (document.activeElement as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || (document.activeElement as HTMLElement | null)?.isContentEditable) return;
      e.preventDefault();
      document.querySelector<HTMLInputElement>("[data-sales-search]")?.focus();
    }
  }

  watch([filter, search, size], () => {
    page.value = 1;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => { debounceTimer = null; void fetchList(); }, 250);
  });

  watch(rows, (list) => {
    if (!selectedSale.value) return;
    const found = list.find((r) => r.id === selectedSale.value!.id);
    if (found) selectedSale.value = found;
  });

  onMounted(() => { window.addEventListener("keydown", onGlobalKeydown); void reload(); });
  onBeforeUnmount(() => {
    window.removeEventListener("keydown", onGlobalKeydown);
    if (debounceTimer) clearTimeout(debounceTimer);
  });

  return {
    t, locale, search, filter, loading, loadError, page, size, totalItems, sales, counts, hasActiveFilters,
    updatedAt, fmt, fmtUpdated, reload, goToPage,
    netTotal, displayStatus, isRefunded, isFullyRefunded,
    printingId, reprintReceipt,
    selectedSale, drawerOpen, receipt, receiptLoading, receiptError, openDrawer, closeDrawer,
    canVoidPermission, canVoidSale, voidTarget, voidReason, voidError, voiding,
    canSubmitVoid, openVoidModal, closeVoid, confirmVoid,
    canRefundSale, refundTarget, refundData, refundQtys, refundMethod, refundReason, refundError, loadingRefund, refunding,
    refundEstimate, canSubmitRefund, openRefund, closeRefund, fillAllRefund, setRefundQty, confirmRefund, remaining,
  };
}
