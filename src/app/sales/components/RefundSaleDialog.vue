<template>
  <div v-if="open && sale" class="sales-layer dl" @click.self="!busy && $emit('close')">
    <div class="sales-dialog" role="dialog" aria-modal="true" aria-labelledby="refund-title" ref="panel">
      <div class="sales-gh">
        <span class="sales-ico warn" aria-hidden="true">
          <svg class="sales-i" viewBox="0 0 24 24"><path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5"/></svg>
        </span>
        <div class="sales-gh-copy">
          <h2 id="refund-title">{{ t("sales.refundTitle", { saleNo: sale.saleNo }) }}</h2>
          <p>{{ t("sales.refundBody") }}</p>
        </div>
        <button class="sales-ib" type="button" :disabled="busy" :aria-label="t('common.close')" @click="$emit('close')">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>

      <div class="sales-gb">
        <div v-if="loading" class="sales-drawer-loading">
          <div class="sk" style="width:100%;height:56px"></div>
          <div class="sk" style="width:100%;height:56px"></div>
        </div>

        <template v-else-if="data">
          <div class="sales-box">
            <div v-for="item in data.items" :key="item.saleItemId" class="sales-rf">
              <div class="sales-rf-meta">
                <b>{{ item.name }}</b>
                <small class="sales-mono">{{ fmt(item.price - item.discount) }} {{ t("sales.each") }} · {{ t("sales.sold") }} {{ item.qty }}<template v-if="item.refundedQty > 0.005"> ({{ t("sales.refundedShort", { qty: item.refundedQty }) }})</template></small>
              </div>
              <div class="sales-stepper">
                <button type="button" :disabled="busy || cur(item) <= 0" :aria-label="t('sales.decrease')" @click="$emit('set-qty', item.saleItemId, cur(item) - Math.min(1, cur(item)))">
                  <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>
                </button>
                <output class="sales-mono">{{ qtyLabel(cur(item)) }}</output>
                <button type="button" :disabled="busy || cur(item) >= remaining(item) - 0.005" :aria-label="t('sales.increase')" @click="$emit('set-qty', item.saleItemId, cur(item) + Math.min(1, remaining(item) - cur(item)))">
                  <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                </button>
              </div>
            </div>
          </div>

          <button class="sales-btn" type="button" style="align-self:flex-start" :disabled="busy" @click="$emit('fill-all')">{{ t("sales.refundAll") }}</button>

          <div class="sales-refund-meta">
            <label class="sales-field">
              <span class="sales-lab">{{ t("sales.refundMethod") }}</span>
              <select class="sales-select" :value="method" :disabled="busy" @change="$emit('update:method', ($event.target as HTMLSelectElement).value)">
                <option value="cash">{{ t("sales.methodCash") }}</option>
                <option value="card">{{ t("sales.methodCard") }}</option>
                <option value="credit">{{ t("sales.methodCredit") }}</option>
              </select>
            </label>
            <label class="sales-field" style="grid-column: span 2;">
              <span class="sales-lab">{{ t("common.reason") }} <span>{{ t("common.optional") }}</span></span>
              <textarea class="sales-textarea" rows="2" :value="reason" :placeholder="t('sales.refundReasonPlaceholder')" :disabled="busy" @input="$emit('update:reason', ($event.target as HTMLTextAreaElement).value)"></textarea>
            </label>
          </div>

          <div class="tr total sales-refund-total"><span>{{ t("sales.refundEstimate") }}</span><b class="sales-mono">{{ fmt(estimate) }} <small>{{ currency }}</small></b></div>
          <div v-if="error" class="sales-inline-error" role="alert">{{ error }}</div>
        </template>
      </div>

      <div class="sales-gf">
        <button class="sales-btn" type="button" :disabled="busy" @click="$emit('close')">{{ t("common.cancel") }}</button>
        <button class="sales-btn warn-fill" type="button" :disabled="!canSubmit || busy || loading" @click="$emit('submit')">
          <span v-if="busy" class="sales-spin" aria-hidden="true"></span>
          {{ busy ? t("sales.refunding") : t("sales.refundAmountAction", { amount: fmt(estimate) + ' ' + currency }) }}
        </button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import type { RefundableItem, RefundableSale, SaleRecord } from "../../../types";
import { useFocusTrap } from "../useFocusTrap";

const props = defineProps<{
  open: boolean;
  sale: SaleRecord | null;
  data: RefundableSale | null;
  qtys: Record<number, number>;
  method: "cash" | "card" | "credit";
  reason: string;
  estimate: number;
  error: string;
  loading: boolean;
  busy: boolean;
  canSubmit: boolean;
  currency: string;
  fmt: (n: number) => string;
  remaining: (item: RefundableItem) => number;
}>();
defineEmits<{ close: []; submit: []; "fill-all": []; "set-qty": [id: number, value: number]; "update:method": [v: string]; "update:reason": [v: string] }>();
const { t } = useI18n();
const panel = ref<HTMLElement | null>(null);
useFocusTrap(() => props.open, panel);

function cur(item: RefundableItem): number {
  return props.qtys[item.saleItemId] ?? 0;
}
function qtyLabel(n: number): string {
  return Number(n.toFixed(3)).toString();
}
</script>
