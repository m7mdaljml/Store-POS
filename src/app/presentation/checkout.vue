<template>
  <div class="co-shell" :class="{ 'co-sheet-open': sheetOpen }">
    <main class="co-pos">
      <CheckoutHeader
        ref="headerEl"
        :open-session="session.openSession.value"
        :search="search"
        @open-register="showRegisterModal = true"
        @close-register="closeShift"
        @update:search="onSearch"
        @search-enter="onSearchEnter"
        @search-escape="search = ''"
      />

      <div class="co-body">
        <ProductWall
          :products="filteredProducts"
          :categories="catalog.categories"
          :active-tab="activeTab"
          :categories-open="categoriesOpen"
          :query="search"
          :results-count="filteredProducts.length"
          :currency="currency"
          :qty-for="qtyFor"
          @select-tab="
            (tab) => {
              activeTab = tab;
              search = '';
            }
          "
          @toggle-categories="categoriesOpen = !categoriesOpen"
          @clear-search="search = ''"
          @add="addToCart"
          @dec="decrementProduct"
        />

        <TicketPanel
          v-if="view === 'cart'"
          ref="ticketEl"
          :tabs="tabs.tabs.value"
          :active-index="tabs.activeIndex.value"
          :active-sale-no="tabs.active.value.saleNo"
          :items="cart.items"
          :totals="totals"
          :open-session="session.openSession.value"
          :customers="session.customers.value"
          :selected-customer-id="selectedCustomerId"
          :currency="currency"
          :selected-item-id="selectedItemId"
          :fresh-item-id="freshItemId"
          :unlimited-discount="unlimitedDiscount"
          :discount-threshold="settings.discountThreshold"
          :busy="tabs.busy.value"
          @select-tab="selectTicket"
          @new-ticket="startNewTicket"
          @discard-ticket="discardTicket"
          @select-item="selectItem"
          @inc="incrementItem"
          @dec="decrementItem"
          @set-qty="setItemQty"
          @remove="removeItem"
          @clear-ticket="clearTicket"
          @open-register="showRegisterModal = true"
          @charge="goToPayment"
          @pick-customer="(id) => (selectedCustomerId = id)"
          @apply-discount="applyOrderDiscount"
          @clear-discount="cart.setOrderDiscount('fixed', 0)"
        />

        <PaymentView
          v-else-if="view === 'payment'"
          :due="cart.total"
          :currency="currency"
          :method="paymentMethod"
          :cash-received="cashReceived"
          :print-receipt="printReceipt"
          :committing="session.committing.value"
          @back="view = 'cart'"
          @update:method="paymentMethod = $event"
          @update:cash-received="cashReceived = $event"
          @update:print-receipt="printReceipt = $event"
          @key="onPaymentKey"
          @complete="completeSale"
        />

        <SuccessView
          v-else-if="lastSale"
          :sale-no="lastSale.saleNo"
          :total="lastSale.total"
          :change="lastSale.changeGiven"
          :method="lastSale.method"
          :currency="currency"
          :print-receipt="printReceipt"
          @print-again="printLastReceipt"
          @new-sale="startNextSale"
        />
      </div>

      <BottomSheetBar
        :total="cart.total"
        :currency="currency"
        @open="sheetOpen = true"
      />
    </main>

    <button
      v-if="sheetOpen && view === 'cart'"
      class="co-sheet-scrim"
      type="button"
      :aria-label="t('app.close')"
      @click="sheetOpen = false"
    ></button>

    <RegisterOpenModal
      v-if="showRegisterModal"
      :busy="session.registerBusy.value"
      @confirm="confirmOpenRegister"
      @cancel="showRegisterModal = false"
    />
    <RegisterCloseModal
      v-if="showCloseModal"
      :expected="expectedClosingCash"
      :busy="session.registerBusy.value"
      @confirm="confirmCloseRegister"
      @cancel="showCloseModal = false"
    />
  </div>
</template>

<script setup lang="ts">
import "../checkout/checkout.css";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useCatalogStore } from "../../stores/catalog";
import { useSettingsStore } from "../../stores/settings";
import { useCartStore } from "../../stores/cart";
import { useAuth } from "../../composables/useAuth";
import { useScanner } from "../../composables/useScanner";
import { useToast } from "../../composables/useToast";
import { playBeep } from "../../lib/sound";
import { baseCurrencySymbol } from "../../lib/currency";
import { tickClock } from "../../composables/useShellControls";
import { useCheckoutPreferences } from "../checkout/useCheckoutPreferences";
import { useCheckoutSession, type PaymentMethod } from "../checkout/useCheckoutSession";
import { useCheckoutTabs } from "../checkout/useCheckoutTabs";
import { useCheckoutKeyboard } from "../checkout/useCheckoutKeyboard";
import {
  calcTicketTotals,
  cappedOrderDiscount,
  discountAllowed,
  fmtAmount,
  type DiscountType,
} from "../checkout/checkoutMath";
import type { Product, SaleResult } from "../../types";
import CheckoutHeader from "../checkout/components/CheckoutHeader.vue";
import ProductWall from "../checkout/components/ProductWall.vue";
import TicketPanel from "../checkout/components/TicketPanel.vue";
import PaymentView from "../checkout/components/PaymentView.vue";
import SuccessView from "../checkout/components/SuccessView.vue";
import RegisterOpenModal from "../checkout/components/RegisterOpenModal.vue";
import RegisterCloseModal from "../checkout/components/RegisterCloseModal.vue";
import BottomSheetBar from "../checkout/components/BottomSheetBar.vue";

const catalog = useCatalogStore();
const settings = useSettingsStore();
const cart = useCartStore();
const auth = useAuth();
const toast = useToast();
const { t } = useI18n();

const { categoriesOpen, printReceipt } = useCheckoutPreferences();
const session = useCheckoutSession();
const tabs = useCheckoutTabs();

/** `cart` shows the product wall + ticket; `payment` and `success` fill the ticket column. */
const view = ref<"cart" | "payment" | "success">("cart");
const sheetOpen = ref(false);
const showRegisterModal = ref(false);
const showCloseModal = ref(false);
const search = ref("");
const activeTab = ref("quick");
const selectedItemId = ref<number | null>(null);
const freshItemId = ref<number | null>(null);
const selectedCustomerId = ref<number | null>(null);
const paymentMethod = ref<PaymentMethod>("cash");
const cashReceived = ref("");
const lastSale = ref<(SaleResult & { method: PaymentMethod }) | null>(null);

const headerEl = ref<InstanceType<typeof CheckoutHeader> | null>(null);
const ticketEl = ref<InstanceType<typeof TicketPanel> | null>(null);

const currency = computed(
  () => baseCurrencySymbol.value || t("checkout.currencyFallback"),
);

const totals = computed(() =>
  calcTicketTotals(cart.items, cart.orderDiscountType, cart.orderDiscountValue),
);

const filteredProducts = computed(() => {
  const q = search.value.trim().toLowerCase();
  const active = catalog.products.filter((p) => p.is_active === 1);
  if (q) {
    return active.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.barcode?.toLowerCase().includes(q) ?? false),
    );
  }
  if (activeTab.value === "all") return active;
  if (activeTab.value === "quick") return active.filter((p) => p.is_quick === 1);
  return active.filter((p) => {
    const cat = catalog.categories.find((c) => c.id === p.category_id);
    return cat?.name === activeTab.value;
  });
});

const unlimitedDiscount = computed(() => auth.can("sales.discount"));

function qtyFor(productId: number): number {
  return cart.items.find((i) => i.productId === productId)?.qty ?? 0;
}

function onSearch(value: string): void {
  search.value = value;
}

function onSearchEnter(): void {
  const match = filteredProducts.value[0];
  if (match) addToCart(match);
}

function addToCart(p: Product): void {
  if (p.stock_qty <= 0) {
    toast.error(t("checkout.outOfStock", { name: p.name }));
    return;
  }
  const inCartQty = qtyFor(p.id);
  if (inCartQty >= p.stock_qty) {
    toast.error(
      t("checkout.stockLimit", { stock: p.stock_qty, name: p.name }),
    );
    return;
  }
  cart.add({
    productId: p.id,
    name: p.name,
    price: p.sell_price,
    qty: 1,
    discount: 0,
    costPrice: p.cost_price ?? 0,
    taxRate: p.tax_rate ?? 0,
  });
  selectedItemId.value = p.id;
  freshItemId.value = p.id;
  playBeep("click");
}

function decrementProduct(p: Product): void {
  decrementItem(p.id);
}

function incrementItem(productId: number): void {
  const p = catalog.products.find((x) => x.id === productId);
  if (p) addToCart(p);
}

function decrementItem(productId: number): void {
  const item = cart.items.find((i) => i.productId === productId);
  if (!item) return;
  if (item.qty <= 1) {
    removeItem(productId);
    return;
  }
  cart.setQty(productId, item.qty - 1);
  playBeep("click");
}

function setItemQty(productId: number, qty: number): void {
  const item = cart.items.find((i) => i.productId === productId);
  if (!item) return;
  const next = Math.floor(Number(qty));
  if (!Number.isFinite(next) || next < 1) return;
  const p = catalog.products.find((x) => x.id === productId);
  if (p && next > p.stock_qty) {
    toast.error(t("checkout.stockLimit", { stock: p.stock_qty, name: p.name }));
    cart.setQty(productId, p.stock_qty);
    return;
  }
  cart.setQty(productId, next);
  playBeep("click");
}

/** Undoable line removal (replaces the old confirm dialog). */
function removeItem(productId: number): void {
  const index = cart.items.findIndex((i) => i.productId === productId);
  if (index < 0) return;
  const removed = { ...cart.items[index] };
  cart.remove(productId);
  if (selectedItemId.value === productId) selectedItemId.value = null;
  playBeep("click");
  toast.undo(t("checkout.itemRemoved", { name: removed.name }), () => {
    const restored = { ...removed };
    cart.add(restored);
    selectedItemId.value = restored.productId;
    freshItemId.value = restored.productId;
  });
}

function selectItem(productId: number): void {
  selectedItemId.value = selectedItemId.value === productId ? null : productId;
}

function clearTicket(): void {
  tabs.clearTicket();
  selectedItemId.value = null;
  selectedCustomerId.value = null;
}

async function selectTicket(index: number): Promise<void> {
  await tabs.selectTicket(index);
  selectedItemId.value = null;
  selectedCustomerId.value = tabs.activeCustomerId.value;
  if (view.value === "payment") view.value = "cart";
}

async function startNewTicket(): Promise<void> {
  await tabs.startNewTicket();
  selectedItemId.value = null;
  selectedCustomerId.value = null;
  if (view.value !== "cart") view.value = "cart";
}

async function discardTicket(index: number): Promise<void> {
  await tabs.discardTicket(index);
  selectedItemId.value = null;
  selectedCustomerId.value = tabs.activeCustomerId.value;
  if (view.value !== "cart") view.value = "cart";
}

function applyOrderDiscount(payload: { type: DiscountType; value: number }): void {
  const amount = cappedOrderDiscount(
    payload.type,
    payload.value,
    cart.subtotal,
  );
  if (!discountAllowed(amount, unlimitedDiscount.value, settings.discountThreshold)) {
    toast.error(
      t("checkout.discountTooHigh", {
        amount: fmtAmount(amount),
        limit: fmtAmount(settings.discountThreshold),
      }),
    );
    return;
  }
  cart.setOrderDiscount(payload.type, payload.value);
}

function goToPayment(): void {
  if (!cart.items.length) return;
  if (!session.openSession.value) {
    showRegisterModal.value = true;
    return;
  }
  paymentMethod.value = "cash";
  cashReceived.value = fmtAmount(cart.total);
  view.value = "payment";
  sheetOpen.value = true;
}

function onPaymentKey(key: string): boolean {
  if (key === "bk") {
    cashReceived.value = cashReceived.value.slice(0, -1);
    return true;
  }
  if (key === "." && cashReceived.value.includes(".")) return false;
  cashReceived.value = (cashReceived.value + key).slice(0, 12);
  return true;
}

async function completeSale(): Promise<void> {
  if (view.value !== "payment" || session.committing.value) return;
  if (!session.openSession.value) {
    toast.error(t("checkout.registerRequired"));
    return;
  }
  const due = cart.total;
  if (paymentMethod.value === "cash" && (parseFloat(cashReceived.value || "0") || 0) + 0.0005 < due) {
    toast.error(t("checkout.stillToPay"));
    return;
  }
  try {
    const sale = await session.submitSale({
      items: cart.items,
      orderDiscount: cart.orderDiscountAmount,
      tax: cart.tax,
      total: due,
      method: paymentMethod.value,
      cashReceived: parseFloat(cashReceived.value || "0") || 0,
      customerId: selectedCustomerId.value ?? tabs.activeCustomerId.value,
      heldSaleId: tabs.activeSaleId.value,
    });
    lastSale.value = { ...sale, method: paymentMethod.value };
    view.value = "success";
    tabs.removeCompletedTicket();
    selectedItemId.value = null;
    selectedCustomerId.value = null;
    playBeep("success");
    if (printReceipt.value) {
      void session.printSaleReceipt(sale.saleId).catch((e: unknown) => {
        toast.error(t("checkout.printFailed", { error: String(e) }));
      });
    }
    void Promise.allSettled([catalog.load(), session.loadOpenSession()]);
  } catch (e: unknown) {
    toast.error(String(e));
  }
}

function printLastReceipt(): void {
  if (!lastSale.value) return;
  void session.printSaleReceipt(lastSale.value.saleId).catch((e: unknown) => {
    toast.error(t("checkout.printFailed", { error: String(e) }));
  });
}

function startNextSale(): void {
  lastSale.value = null;
  view.value = "cart";
  sheetOpen.value = false;
  search.value = "";
  cashReceived.value = "";
  nextTick(() => focusSearch(false));
}

async function confirmOpenRegister(amount: number): Promise<void> {
  try {
    await session.openRegister(amount);
    showRegisterModal.value = false;
    toast.success(t("checkout.registerOpened"));
    playBeep("success");
  } catch (e: unknown) {
    toast.error(String(e));
  }
}

const expectedClosingCash = computed(() => {
  const s = session.openSession.value;
  if (!s) return 0;
  return s.expectedCash ?? s.openingCash + s.cashPaid - s.changeGiven;
});

function closeShift(): void {
  if (!session.openSession.value) return;
  showCloseModal.value = true;
}

async function confirmCloseRegister(amount: number): Promise<void> {
  try {
    const closed = await session.closeRegister(amount);
    showCloseModal.value = false;
    toast.info(
      t("checkout.registerClosedSummary", {
        variance: fmtAmount(closed.variance ?? 0),
      }),
    );
  } catch (e: unknown) {
    toast.error(String(e));
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return Boolean(
    el.closest("input, textarea, select, [contenteditable='true'], [role='textbox']"),
  );
}

function shouldKeepScanFocus(target?: EventTarget | null): boolean {
  if (view.value !== "cart") return false;
  if (showRegisterModal.value || showCloseModal.value) return false;
  const active = (target ?? document.activeElement) as HTMLElement | null;
  if (active?.closest(".co-srch")) return false;
  if (isEditableTarget(active)) return false;
  return true;
}

function ensureScanFocus(): void {
  if (!shouldKeepScanFocus()) return;
  requestAnimationFrame(() => {
    if (shouldKeepScanFocus()) focusSearch(false);
  });
}

function focusSearch(select = true): void {
  headerEl.value?.focus();
  if (select) {
    const input = document.querySelector<HTMLInputElement>(".co-srch input");
    input?.select();
  }
}

useScanner({
  burstMs: 100,
  onScan: (code) => {
    const product = catalog.products.find(
      (p) => p.is_active === 1 && p.barcode === code,
    );
    if (!product) {
      search.value = "";
      toast.error(t("checkout.discardedNoProduct", { code }));
      playBeep("error");
      return;
    }
    addToCart(product);
    search.value = "";
    focusSearch(false);
  },
});

const { onKeyDown } = useCheckoutKeyboard({
  focusSearch: () => focusSearch(true),
  newTicket: () => void startNewTicket(),
  charge: goToPayment,
  completePayment: () => void completeSale(),
  newSale: startNextSale,
  backFromPayment: () => {
    view.value = "cart";
  },
  clearSearch: () => {
    if (search.value) search.value = "";
  },
  closePopovers: () => ticketEl.value?.closePopover() ?? false,
  onPaymentKey: (key) =>
    paymentMethod.value === "cash" ? onPaymentKey(key) : false,
  isPaymentView: () => view.value === "payment",
  isSuccessView: () => view.value === "success",
  isBusy: () => tabs.busy.value || session.committing.value,
});

function onGlobalPointerDown(e: PointerEvent): void {
  if (isEditableTarget(e.target)) return;
  ensureScanFocus();
}

function onGlobalFocusIn(e: FocusEvent): void {
  if (isEditableTarget(e.target)) return;
  ensureScanFocus();
}

watch([view, showRegisterModal, showCloseModal], () => {
  ensureScanFocus();
});

onMounted(async () => {
  window.addEventListener("keydown", onKeyDown);
  document.addEventListener("pointerdown", onGlobalPointerDown);
  document.addEventListener("focusin", onGlobalFocusIn);
  await Promise.allSettled([
    catalog.loaded ? Promise.resolve() : catalog.load(),
    settings.loaded ? Promise.resolve() : settings.load(),
    session.loadOpenSession(),
    session.loadCustomers(),
    tabs.loadHeldTabs(),
  ]);
  ensureScanFocus();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
  document.removeEventListener("pointerdown", onGlobalPointerDown);
  document.removeEventListener("focusin", onGlobalFocusIn);
});

// Keep the shared live clock ticking on the focus-mode page.
tickClock();
</script>

