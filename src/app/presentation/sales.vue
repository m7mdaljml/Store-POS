<template>
  <div class="sales-page">
    <div class="sales-ttl">
      <div>
        <h1>{{ t("sales.title") }}</h1>
        <p aria-live="polite">{{ subtitle }}</p>
      </div>
      <div class="sales-ttl-actions">
        <span class="sales-upd">{{ t("sales.updatedAt", { time: fmtUpdated() }) }}</span>
        <button class="sales-btn" type="button" :disabled="loading" @click="reload()">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 11-3-6.7M21 4v5h-5"/></svg>
          {{ t("common.refresh") }}
        </button>
      </div>
    </div>

    <SalesToolbar
      :search="search"
      :filter="filter"
      :counts="counts"
      @update:search="search = $event"
      @update:filter="filter = $event"
    />

    <SalesTable
      :sales="sales"
      :loading="loading"
      :load-error="loadError"
      :page="page"
      :page-size="size"
      :total-items="totalItems"
      :selected-id="selectedSale?.id ?? null"
      :menu-id="menuId"
      :printing-id="printingId"
      :has-active-filters="hasActiveFilters"
      :currency="currency"
      :can-refund="canRefundSale"
      :can-void="canVoidSale"
      :fmt="fmt"
      @open="onOpen"
      @print="reprintReceipt"
      @refund="openRefund"
      @void="openVoidModal"
      @toggle-menu="toggleMenu"
      @close-menu="menuId = null"
      @clear-filters="clearFilters"
      @retry="reload()"
      @update:page="goToPage"
    />

    <SaleDetailsDrawer
      :open="drawerOpen"
      :trap-active="drawerOpen && !voidTarget && !refundTarget"
      :sale="selectedSale"
      :receipt="receipt"
      :loading="receiptLoading"
      :error="receiptError"
      :currency="currency"
      :can-refund="!!selectedSale && canRefundSale(selectedSale)"
      :can-void="!!selectedSale && canVoidSale(selectedSale)"
      :fmt="fmt"
      @close="closeDrawer"
      @print="reprintReceipt"
      @refund="openRefund"
      @void="openVoidModal"
      @retry="selectedSale && openDrawer(selectedSale)"
    />

    <VoidSaleDialog
      :open="!!voidTarget"
      :sale="voidTarget"
      :reason="voidReason"
      :error="voidError"
      :busy="voiding"
      :can-submit="canSubmitVoid"
      :currency="currency"
      :fmt="fmt"
      @close="closeVoid"
      @submit="confirmVoid"
      @update:reason="voidReason = $event"
    />

    <RefundSaleDialog
      :open="!!refundTarget"
      :sale="refundTarget"
      :data="refundData"
      :qtys="refundQtys"
      :method="refundMethod"
      :reason="refundReason"
      :estimate="refundEstimate"
      :error="refundError"
      :loading="loadingRefund"
      :busy="refunding"
      :can-submit="canSubmitRefund"
      :currency="currency"
      :fmt="fmt"
      :remaining="remaining"
      @close="closeRefund"
      @submit="confirmRefund"
      @fill-all="fillAllRefund"
      @set-qty="(id, v) => setRefundQty(id, v)"
      @update:method="refundMethod = $event as any"
      @update:reason="refundReason = $event"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSalesPage } from "../sales/useSalesPage";
import SalesToolbar from "../sales/components/SalesToolbar.vue";
import SalesTable from "../sales/components/SalesTable.vue";
import SaleDetailsDrawer from "../sales/components/SaleDetailsDrawer.vue";
import VoidSaleDialog from "../sales/components/VoidSaleDialog.vue";
import RefundSaleDialog from "../sales/components/RefundSaleDialog.vue";
import { baseCurrencySymbol } from "../../lib/currency";
import "../sales/sales.css";

const { t } = useI18n();
const s = useSalesPage();
const {
  search, filter, loading, loadError, page, size, totalItems, sales, counts, hasActiveFilters,
  fmt, fmtUpdated, reload, goToPage,
  printingId, reprintReceipt,
  selectedSale, drawerOpen, receipt, receiptLoading, receiptError, openDrawer, closeDrawer,
  canRefundSale, canVoidSale,
  voidTarget, voidReason, voidError, voiding, canSubmitVoid, openVoidModal, closeVoid, confirmVoid,
  refundTarget, refundData, refundQtys, refundMethod, refundReason, refundError, loadingRefund, refunding,
  refundEstimate, canSubmitRefund, openRefund, closeRefund, fillAllRefund, setRefundQty, confirmRefund, remaining,
} = s;

const menuId = ref<number | null>(null);
const currency = computed(() => baseCurrencySymbol.value || "JD");

const subtitle = computed(() => {
  const n = (totalItems.value ?? sales.value.length);
  if (loading.value) return t("sales.loading");
  if (hasActiveFilters.value) return t("sales.subtitleFiltered", { count: n });
  return t("sales.subtitleTotal", { count: n });
});

function toggleMenu(id: number) { menuId.value = menuId.value === id ? null : id; }
function onOpen(sale: any) { menuId.value = null; void openDrawer(sale); }
function clearFilters() { filter.value = "all"; search.value = ""; }

function onDocClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null;
  if (!target?.closest(".sales-menu-wrap") && !target?.closest(".sales-menu")) menuId.value = null;
}
function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") {
    if (menuId.value != null) { menuId.value = null; return; }
    if (voidTarget.value && !voiding.value) { closeVoid(); return; }
    if (refundTarget.value && !refunding.value) { closeRefund(); return; }
    if (drawerOpen.value) { closeDrawer(); return; }
  }
}
onMounted(() => { document.addEventListener("click", onDocClick); window.addEventListener("keydown", onKey); });
onBeforeUnmount(() => { document.removeEventListener("click", onDocClick); window.removeEventListener("keydown", onKey); });
</script>
