<template>
  <div class="sales-card">
    <div class="sales-table-wrap">
      <table class="sales-table">
        <thead>
          <tr>
            <th scope="col">{{ t("sales.colSaleNo") }}</th>
            <th scope="col">{{ t("sales.colDate") }}</th>
            <th scope="col">{{ t("sales.colCashier") }}</th>
            <th scope="col">{{ t("sales.colCustomer") }}</th>
            <th scope="col">{{ t("sales.colItems") }}</th>
            <th scope="col" class="r">{{ t("sales.colTotal") }}</th>
            <th scope="col">{{ t("common.status") }}</th>
            <th scope="col" class="r"><span class="sr-only">{{ t("sales.colActions") }}</span></th>
          </tr>
        </thead>

        <tbody v-if="loading">
          <tr v-for="n in 5" :key="'sk-'+n" class="sk-row">
            <td><i class="sk" style="width:92px"></i></td>
            <td><i class="sk" style="width:118px"></i></td>
            <td><i class="sk" style="width:90px"></i></td>
            <td><i class="sk" style="width:96px"></i></td>
            <td><i class="sk" style="width:28px"></i></td>
            <td class="r"><i class="sk" style="width:84px; margin-inline-start:auto"></i></td>
            <td><i class="sk" style="width:96px"></i></td>
            <td></td>
          </tr>
        </tbody>

        <tbody v-else>
          <tr
            v-for="sale in sales"
            :key="sale.id"
            tabindex="0"
            class="sales-row"
            :class="{ voided: sale.status === 'voided', selected: selectedId === sale.id }"
            @click="focusAndOpen(sale, $event)"
            @keydown.enter.prevent="$emit('open', sale)"
          >
            <td><span class="sales-no">{{ sale.saleNo }}</span></td>
            <td>
              <span class="sales-date">{{ fmtDate(sale.createdAt, locale) }}</span>
              <span class="sales-time">{{ fmtTime(sale.createdAt, locale) }}</span>
            </td>
            <td>
              <div class="sales-cashier">
                <span class="sales-avatar" :style="{ '--h': avatarHue(sale.userName || 'A') }">
                  {{ (sale.userName || '?').charAt(0).toUpperCase() }}
                </span>
                <span>{{ sale.userName || '—' }}</span>
              </div>
            </td>
            <td>
              <span v-if="sale.customerName">{{ sale.customerName }}</span>
              <span v-else class="sales-walkin">{{ t("sales.walkIn") }}</span>
            </td>
            <td class="sales-mono">{{ sale.itemCount }}</td>
            <td class="r">
              <span class="sales-total" :class="{ struck: sale.status === 'voided' }">
                {{ fmt(netTotal(sale)) }}<small class="sales-cur">{{ currency }}</small>
              </span>
            </td>
            <td>
              <span class="sales-pill" :class="displayStatus(sale)">
                <i aria-hidden="true"></i>{{ statusLabel(sale) }}
              </span>
            </td>
            <td class="r">
              <div class="sales-acts" @click.stop>
                <button class="sales-ib" type="button" :disabled="printingId === sale.id" :aria-label="t('sales.printReceiptTitle') + ' ' + sale.saleNo" :title="t('sales.printReceiptTitle')" @click="$emit('print', sale)">
                  <span v-if="printingId === sale.id" class="sales-spin sm" aria-hidden="true"></span>
                  <svg v-else class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M6 18H4v-7h16v7h-2M7 14h10v6H7z"/></svg>
                </button>

                <div class="sales-menu-wrap">
                  <button
                    :ref="(el) => setTriggerEl(sale.id, el)"
                    class="sales-ib"
                    type="button"
                    :aria-label="t('sales.moreActionsFor', { saleNo: sale.saleNo })"
                    aria-haspopup="menu"
                    :aria-expanded="menuId === sale.id"
                    @click="$emit('toggle-menu', sale.id)"
                  >
                    <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>
                  </button>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- states -->
    <div v-if="!loading && loadError" class="sales-empty" role="alert">
      <div class="sales-empty-ring" aria-hidden="true"><svg class="sales-i lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.01"/></svg></div>
      <b>{{ t("sales.loadErrorTitle") }}</b>
      <span>{{ loadError }}</span>
      <button class="sales-btn" type="button" @click="$emit('retry')">{{ t("sales.tryAgain") }}</button>
    </div>
    <div v-else-if="!loading && !sales.length && !hasActiveFilters" class="sales-empty">
      <div class="sales-empty-ring" aria-hidden="true"><svg class="sales-i lg" viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg></div>
      <b>{{ t("sales.emptyTitle") }}</b>
      <span>{{ t("sales.emptyBody") }}</span>
    </div>
    <div v-else-if="!loading && !sales.length && hasActiveFilters" class="sales-empty">
      <div class="sales-empty-ring" aria-hidden="true"><svg class="sales-i lg" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></div>
      <b>{{ t("sales.noResultsTitle") }}</b>
      <span>{{ t("sales.noResultsBody") }}</span>
      <button class="sales-btn" type="button" @click="$emit('clear-filters')">{{ t("sales.clearFilters") }}</button>
    </div>

    <div v-if="!loading && !loadError && sales.length" class="sales-foot">
      <span class="sales-showing">
        {{ t("sales.showingRange", { from: rangeFrom, to: rangeTo, total: shownTotal }) }}
      </span>
      <Paginator :page="page" :page-size="pageSize" :total-items="totalItems" :disabled="loading" @update:page="$emit('update:page', $event)" />
    </div>

    <Teleport to="body">
      <div
        v-if="activeMenuSale"
        ref="menuEl"
        class="sales-menu"
        :style="menuStyle"
        role="menu"
        @click.stop
        @keydown="onMenuKeydown"
        @keydown.esc.stop="closeMenuAndRestoreFocus"
      >
        <button role="menuitem" type="button" class="warn" :disabled="!canRefund(activeMenuSale)" @click="emit('refund', activeMenuSale); emit('close-menu')">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"/></svg>
          {{ t("sales.refund") }}
        </button>
        <hr />
        <button role="menuitem" type="button" class="danger" :disabled="!canVoid(activeMenuSale)" @click="emit('void', activeMenuSale); emit('close-menu')">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
          {{ t("sales.voidAction") }}
        </button>
      </div>
    </Teleport>
  </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Paginator from "../../../components/Paginator.vue";
import type { SaleRecord } from "../../../types";
import { avatarHue, displayStatus, fmtDate, fmtTime, netTotal } from "../salesUtils";

const props = defineProps<{
  sales: SaleRecord[];
  loading: boolean;
  loadError: string | null;
  page: number;
  pageSize: number;
  totalItems: number | null;
  selectedId: number | null;
  menuId: number | null;
  printingId: number | null;
  hasActiveFilters: boolean;
  currency: string;
  canRefund: (sale: SaleRecord) => boolean;
  canVoid: (sale: SaleRecord) => boolean;
  fmt: (n: number) => string;
}>();
const emit = defineEmits<{
  open: [sale: SaleRecord];
  print: [sale: SaleRecord];
  refund: [sale: SaleRecord];
  void: [sale: SaleRecord];
  "toggle-menu": [id: number];
  "close-menu": [];
  "clear-filters": [];
  retry: [];
  "update:page": [page: number];
}>();
const { t, locale } = useI18n();
const menuEl = ref<HTMLElement | null>(null);
const triggerEls = new Map<number, HTMLButtonElement>();
const menuStyle = ref<Record<string, string>>({ visibility: "hidden" });

const activeMenuSale = computed(() =>
  props.menuId == null ? null : props.sales.find((s) => s.id === props.menuId) ?? null,
);

function setTriggerEl(id: number, el: unknown) {
  if (el instanceof HTMLButtonElement) {
    triggerEls.set(id, el);
  } else {
    triggerEls.delete(id);
  }
}

function positionMenu() {
  if (props.menuId == null) return;
  const trigger = triggerEls.get(props.menuId);
  const menu = menuEl.value;
  if (!trigger || !menu || !trigger.isConnected) {
    emit("close-menu");
    return;
  }
  const rect = trigger.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
    emit("close-menu");
    return;
  }
  const menuW = menu.offsetWidth || 190;
  const menuH = menu.offsetHeight || 108;
  const gap = 4;
  const pad = 8;

  const fitsBelow = rect.bottom + gap + menuH <= window.innerHeight - pad;
  const fitsAbove = rect.top - gap - menuH >= pad;
  let top = fitsBelow || !fitsAbove ? rect.bottom + gap : rect.top - gap - menuH;
  top = Math.max(pad, Math.min(top, window.innerHeight - menuH - pad));

  const isRtl = getComputedStyle(trigger).direction === "rtl";
  let left = isRtl ? rect.left : rect.right - menuW;
  left = Math.max(pad, Math.min(left, window.innerWidth - menuW - pad));

  menuStyle.value = {
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
    visibility: "visible",
  };
}

function closeMenuAndRestoreFocus() {
  const id = props.menuId;
  emit("close-menu");
  if (id != null) {
    triggerEls.get(id)?.focus();
  }
}

function onViewportChange() {
  if (props.menuId != null) positionMenu();
}

watch(() => props.menuId, (id) => {
  if (id == null) {
    menuStyle.value = { visibility: "hidden" };
    return;
  }
  menuStyle.value = { visibility: "hidden" };
  void nextTick(() => {
    positionMenu();
    menuEl.value?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  });
});

watch(activeMenuSale, (sale) => {
  if (props.menuId != null && !sale) emit("close-menu");
});

onMounted(() => {
  window.addEventListener("scroll", onViewportChange, true);
  window.addEventListener("resize", onViewportChange);
});
onBeforeUnmount(() => {
  window.removeEventListener("scroll", onViewportChange, true);
  window.removeEventListener("resize", onViewportChange);
});

function onMenuKeydown(e: KeyboardEvent) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const menu = (e.currentTarget as HTMLElement | null);
  const buttons = Array.from(menu?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
  if (!buttons.length) return;
  const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = e.key === "ArrowDown"
    ? (idx + 1) % buttons.length
    : (idx <= 0 ? buttons.length - 1 : idx - 1);
  buttons[next]?.focus();
}

const shownTotal = computed(() => props.totalItems ?? props.sales.length);
const rangeFrom = computed(() => (shownTotal.value === 0 ? 0 : (props.page - 1) * props.pageSize + 1));
const rangeTo = computed(() => Math.min(props.page * props.pageSize, shownTotal.value));

function focusAndOpen(sale: SaleRecord, e: MouseEvent) {
  (e.currentTarget as HTMLElement | null)?.focus();
  emit("open", sale);
}

function statusLabel(sale: SaleRecord): string {
  const s = displayStatus(sale);
  if (s === "voided") return t("sales.voided");
  if (s === "refunded") return t("sales.refunded");
  return t("sales.completed");
}
</script>
