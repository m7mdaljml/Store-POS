<template>
  <aside class="co-ticket" :class="{ 'pay-full': false, 'done-full': false }" aria-label="Ticket">
    <div class="co-tabs" role="tablist">
      <div
        v-for="(tab, i) in tabs"
        :key="tab.key"
        class="co-tab-wrap"
        :class="{ on: i === activeIndex }"
      >
        <button
          class="co-tab"
          :class="{ on: i === activeIndex }"
          type="button"
          role="tab"
          :aria-selected="i === activeIndex"
          @click="$emit('select-tab', i)"
        >
          {{ t("checkout.ticket", { n: i + 1 }) }}
          <span v-if="badgeCount(tab, i)" class="co-tb">{{ badgeCount(tab, i) }}</span>
        </button>
        <button
          v-if="tabs.length > 1"
          class="co-tab-x"
          type="button"
          :aria-label="t('checkout.discardTicket')"
          :title="t('checkout.discardTicket')"
          :disabled="busy"
          @click.stop="$emit('discard-ticket', i)"
        >
          <CheckoutIcon name="x" />
        </button>
      </div>
      <button
        class="co-tab"
        type="button"
        :aria-label="t('checkout.newTicket')"
        :title="t('checkout.newTicket')"
        :disabled="busy"
        @click="$emit('new-ticket')"
      >
        <CheckoutIcon name="plus" />
      </button>
    </div>

    <div class="co-meta">
      <div ref="customerWrap" class="co-customer-wrap">
        <button
          class="co-cust"
          type="button"
          :aria-expanded="customerOpen"
          @click="toggleCustomer"
        >
          <span class="co-ca"><CheckoutIcon name="user" /></span>
          <span class="co-cname">{{ customerLabel }}</span>
          <CheckoutIcon name="chev" />
        </button>
        <div v-if="customerOpen" class="co-customer-menu">
          <input
            v-model="customerQuery"
            type="search"
            :placeholder="t('checkout.searchCustomers')"
            :aria-label="t('checkout.searchCustomers')"
          />
          <div class="co-customer-list">
            <button
              type="button"
              :class="{ selected: selectedCustomerId === null }"
              @click="pickCustomer(null)"
            >
              {{ t("checkout.walkIn") }}
            </button>
            <button
              v-for="c in filteredCustomers"
              :key="c.id"
              type="button"
              :class="{ selected: c.id === selectedCustomerId }"
              @click="pickCustomer(c.id)"
            >
              <span class="text-truncate">{{ customerLabelFor(c) }}</span>
            </button>
          </div>
        </div>
      </div>

      <span class="co-no">#{{ activeSaleNo || activeIndex + 1 }}</span>
      <button
        v-if="items.length"
        class="co-lnk"
        type="button"
        @click="$emit('clear-ticket')"
      >
        {{ t("checkout.clear") }}
      </button>
    </div>

    <div class="co-lines">
      <div v-if="!items.length" class="co-empty">
        <div class="co-ring"><CheckoutIcon name="barcode" /></div>
        <b>{{ t("checkout.ticketEmptyTitle") }}</b>
        <span>{{ t("checkout.ticketEmptyHint") }}</span>
      </div>

      <div
        v-for="item in items"
        :key="item.productId"
        class="co-ln"
        :class="{ sel: selectedItemId === item.productId, new: freshItemId === item.productId }"
      >
        <button
          class="co-lrow"
          type="button"
          :aria-expanded="selectedItemId === item.productId"
          @click="$emit('select-item', item.productId)"
        >
          <span class="co-lq">{{ item.qty }}&times;</span>
          <span>
            <b :title="item.name">{{ item.name }}</b>
            <small>{{ fmtAmount(unitPriceWithTax(item)) }} {{ t("checkout.eachUnit") }}</small>
          </span>
          <span class="co-lt">{{ fmtAmount(lineTotalWithTax(item)) }}</span>
        </button>
        <div v-if="selectedItemId === item.productId" class="co-ed">
          <div class="co-stp">
            <button
              type="button"
              :aria-label="t('checkout.decreaseItem', { name: item.name })"
              @click="$emit('dec', item.productId)"
            >
              <CheckoutIcon name="minus" />
            </button>
            <input
              class="co-qty-input"
              type="number"
              min="1"
              step="1"
              inputmode="numeric"
              :value="item.qty"
              :aria-label="t('checkout.quantityFor', { name: item.name })"
              @change="onQtyInput(item.productId, $event)"
              @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
            />
            <button
              type="button"
              :aria-label="t('checkout.increaseItem', { name: item.name })"
              @click="$emit('inc', item.productId)"
            >
              <CheckoutIcon name="plus" />
            </button>
          </div>
          <button class="co-rmv" type="button" @click="$emit('remove', item.productId)">
            <CheckoutIcon name="trash" />{{ t("checkout.remove") }}
          </button>
        </div>
      </div>
    </div>

    <div class="co-perf"></div>

    <div ref="stubEl" class="co-stub">
      <div class="co-row">
        <span>{{ t("checkout.subtotal") }}</span>
        <b>{{ fmtAmount(totals.subtotal) }}</b>
      </div>
      <div v-if="totals.discount > 0" class="co-row dc">
        <span>
          {{ t("checkout.orderDiscount") }}
          <button
            class="co-x"
            type="button"
            :aria-label="t('checkout.removeDiscount')"
            @click="$emit('clear-discount')"
          >
            <CheckoutIcon name="x" />
          </button>
        </span>
        <b>&minus;{{ fmtAmount(totals.discount) }}</b>
      </div>
      <div class="co-row">
        <span>{{ taxLabel }}</span>
        <b>{{ fmtAmount(totals.tax) }}</b>
      </div>

      <div class="co-dwrap">
        <button class="co-dbtn" type="button" @click="toggleDiscount">
          <CheckoutIcon name="tag" />
          {{ totals.discount > 0 ? t("checkout.editDiscount") : t("checkout.addDiscount") }}
        </button>
        <DiscountPopover
          v-if="discountOpen"
          :type="dtype"
          :value="dval"
          :currency="currency"
          :unlimited="unlimitedDiscount"
          :threshold="discountThreshold"
          @update:type="setType"
          @update:value="dval = $event"
          @apply="applyDiscount"
          @close="discountOpen = false"
        />
      </div>

      <div class="co-tot">
        <span>{{ t("checkout.total") }}</span>
        <b>{{ fmtAmount(totals.total) }}<small>{{ currency }}</small></b>
      </div>

      <button
        v-if="!openSession"
        class="co-charge lock"
        type="button"
        @click="$emit('open-register')"
      >
        <CheckoutIcon name="lock" />{{ t("checkout.openRegisterCta") }}
      </button>
      <button
        v-else-if="items.length"
        class="co-charge"
        type="button"
        :disabled="busy"
        @click="$emit('charge')"
      >
        {{ t("checkout.charge") }} <kbd class="co-kbd">F11</kbd>
        <span class="co-amt">{{ fmtAmount(totals.total) }} {{ currency }}</span>
      </button>
      <button v-else class="co-charge" type="button" disabled>
        {{ t("checkout.charge") }}
        <span class="co-amt">0.000 {{ currency }}</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import DiscountPopover from "./DiscountPopover.vue";
import { fmtAmount, type DiscountType, type TicketTotals } from "../checkoutMath";
import type { CartItem, CustomerLite, SaleSession } from "../../../types";
import type { TicketTab } from "../useCheckoutTabs";

const props = defineProps<{
  tabs: TicketTab[];
  activeIndex: number;
  activeSaleNo: string | null;
  items: CartItem[];
  totals: TicketTotals;
  openSession: SaleSession | null;
  customers: CustomerLite[];
  selectedCustomerId: number | null;
  currency: string;
  selectedItemId: number | null;
  freshItemId: number | null;
  unlimitedDiscount: boolean;
  discountThreshold: number;
  busy: boolean;
}>();

const emit = defineEmits<{
  "select-tab": [index: number];
  "new-ticket": [];
  "discard-ticket": [index: number];
  "select-item": [productId: number];
  inc: [productId: number];
  dec: [productId: number];
  "set-qty": [productId: number, qty: number];
  remove: [productId: number];
  "clear-ticket": [];
  "open-register": [];
  charge: [];
  "pick-customer": [id: number | null];
  "apply-discount": [payload: { type: DiscountType; value: number }];
  "clear-discount": [];
}>();

const { t } = useI18n();
const discountOpen = ref(false);
const dtype = ref<DiscountType>("fixed");
const dval = ref("");
const customerOpen = ref(false);
const customerQuery = ref("");
const customerWrap = ref<HTMLElement | null>(null);
const stubEl = ref<HTMLElement | null>(null);

const taxRate = computed(() => props.items.find((i) => (i.taxRate ?? 0) > 0)?.taxRate ?? 0);
const taxLabel = computed(() =>
  taxRate.value > 0
    ? t("checkout.taxRate", { rate: taxRate.value })
    : t("checkout.tax"),
);

const selectedCustomer = computed(
  () => props.customers.find((c) => c.id === props.selectedCustomerId) ?? null,
);
const customerLabel = computed(() =>
  selectedCustomer.value ? customerLabelFor(selectedCustomer.value) : t("checkout.walkIn"),
);

const filteredCustomers = computed(() => {
  const q = customerQuery.value.trim().toLowerCase();
  if (!q) return props.customers;
  return props.customers.filter((c) =>
    [c.name, c.phone].filter(Boolean).some((v) => (v as string).toLowerCase().includes(q)),
  );
});

function customerLabelFor(c: CustomerLite): string {
  return c.phone ? `${c.name} (${c.phone})` : c.name;
}

function unitPriceWithTax(item: CartItem): number {
  return item.price * (1 + (item.taxRate ?? 0) / 100);
}

function lineTotalWithTax(item: CartItem): number {
  return Math.max(0, item.price - item.discount) * item.qty * (1 + (item.taxRate ?? 0) / 100);
}

function badgeCount(tab: TicketTab, index: number): number {
  return index === props.activeIndex ? props.items.reduce((s, i) => s + i.qty, 0) : tab.itemCount;
}

function toggleDiscount(): void {
  discountOpen.value = !discountOpen.value;
  customerOpen.value = false;
  dtype.value = "fixed";
  dval.value = "";
}

function setType(type: DiscountType): void {
  dtype.value = type;
  dval.value = "";
}

function applyDiscount(): void {
  const value = Number(dval.value);
  if (!isNaN(value) && value > 0) {
    emit("apply-discount", { type: dtype.value, value });
    discountOpen.value = false;
  }
}

function toggleCustomer(): void {
  customerOpen.value = !customerOpen.value;
  discountOpen.value = false;
}

function pickCustomer(id: number | null): void {
  emit("pick-customer", id);
  customerQuery.value = "";
  customerOpen.value = false;
}

function onQtyInput(productId: number, e: Event): void {
  const input = e.target as HTMLInputElement;
  const raw = input.value.trim();
  const qty = Math.floor(Number(raw));
  if (!Number.isFinite(qty) || qty < 1) {
    // Reset invalid/empty input back to the current cart quantity.
    const current = props.items.find((i) => i.productId === productId)?.qty ?? 1;
    input.value = String(current);
    return;
  }
  emit("set-qty", productId, qty);
}

/** Escape / outside-click helper consumed by the checkout page. */
function closePopover(): boolean {
  if (discountOpen.value) {
    discountOpen.value = false;
    return true;
  }
  if (customerOpen.value) {
    customerOpen.value = false;
    return true;
  }
  return false;
}

function onDocClick(e: MouseEvent): void {
  const target = e.target as Node;
  if (discountOpen.value && !stubEl.value?.contains(target)) {
    discountOpen.value = false;
  }
  if (customerOpen.value && !customerWrap.value?.contains(target)) {
    customerOpen.value = false;
  }
}

onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));

defineExpose({ closePopover });
</script>
