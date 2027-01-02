<template>
  <div v-if="open && sale" class="sales-layer dr" @click.self="$emit('close')">
    <aside class="sales-drawer" role="dialog" aria-modal="true" :aria-label="sale.saleNo" ref="panel">
      <div class="sales-dh">
        <h2 class="sales-mono">{{ sale.saleNo }}</h2>
        <span class="sales-pill" :class="status"><i aria-hidden="true"></i>{{ statusLabel }}</span>
        <button class="sales-ib" type="button" :aria-label="t('common.close')" @click="$emit('close')">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>

      <div class="sales-db">
        <div v-if="loading" class="sales-drawer-loading">
          <div class="sk" style="width:70%;height:14px"></div>
          <div class="sk" style="width:100%;height:90px"></div>
          <div class="sk" style="width:100%;height:120px"></div>
        </div>

        <template v-else>
          <div v-if="sale.status === 'voided'" class="sales-note danger">
            <b>{{ t("sales.voided") }}</b>
            <span v-if="sale.voidReason">{{ t("sales.reasonLabel") }}: {{ sale.voidReason }}</span>
          </div>

          <div class="sales-grid2">
            <div><small>{{ t("sales.colDate") }}</small><b>{{ fmtDate((receipt?.createdAt ?? sale.createdAt), locale) }}</b></div>
            <div><small>{{ t("sales.colTime") }}</small><b class="sales-mono">{{ fmtTime((receipt?.createdAt ?? sale.createdAt), locale) }}</b></div>
            <div><small>{{ t("sales.colCashier") }}</small><b>{{ sale.userName || '—' }}</b></div>
            <div><small>{{ t("sales.colCustomer") }}</small><b>{{ sale.customerName || t("sales.walkIn") }}</b></div>
          </div>

          <div v-if="receiptError" class="sales-inline-error" role="alert">
            <span>{{ receiptError }}</span>
            <button class="sales-btn sm" type="button" @click="$emit('retry')">{{ t("common.retry") }}</button>
          </div>

          <div v-if="receipt" class="sales-items-box">
            <div class="sales-box-label">{{ t("sales.items") }}<span>{{ receipt.items.length }}</span></div>
            <div class="sales-box">
              <div v-for="(it, idx) in receipt.items" :key="idx" class="sales-item-line">
                <span class="q">{{ it.qty }}×</span>
                <div class="meta">
                  <b>{{ it.name }}</b>
                  <small class="sales-mono">{{ fmt(it.price - (it.discount || 0)) }} {{ t("sales.each") }}</small>
                </div>
                <span class="lt sales-mono">{{ fmt(it.subtotal) }}</span>
              </div>
            </div>
          </div>

          <div v-if="receipt" class="sales-totals">
            <div class="tr"><span>{{ t("sales.subtotal") }}</span><b>{{ fmt(receipt.subtotal) }}</b></div>
            <div v-if="receipt.itemDiscount > 0.005" class="tr"><span>{{ t("sales.itemDiscounts") }}</span><b>-{{ fmt(receipt.itemDiscount) }}</b></div>
            <div v-if="receipt.orderDiscount > 0.005" class="tr"><span>{{ t("sales.orderDiscount") }}</span><b>-{{ fmt(receipt.orderDiscount) }}</b></div>
            <div class="tr"><span>{{ t("sales.tax") }}</span><b>{{ fmt(receipt.tax) }}</b></div>
            <div class="tr total"><span>{{ t("common.total") }}</span><b>{{ fmt(receipt.total) }} <small>{{ currency }}</small></b></div>
          </div>

          <div v-if="receipt && receipt.payments && receipt.payments.length" class="sales-payments">
            <div class="sales-box-label">{{ t("sales.payment") }}</div>
            <div class="tr" v-for="(p, i) in receipt.payments" :key="i">
              <span>{{ methodLabel(p.method) }}</span>
              <b>{{ fmt(p.amount) }}</b>
            </div>
            <div v-if="receipt.changeGiven > 0.005" class="tr"><span>{{ t("sales.changeGiven") }}</span><b>{{ fmt(receipt.changeGiven) }}</b></div>
          </div>
        </template>
      </div>

      <div class="sales-df">
        <button class="sales-btn" type="button" @click="$emit('print', sale)">{{ t("sales.receiptAction") }}</button>
        <button class="sales-btn warn" type="button" :disabled="!canRefund" @click="$emit('refund', sale)">{{ t("sales.refund") }}</button>
        <button class="sales-btn danger" type="button" :disabled="!canVoid" @click="$emit('void', sale)">{{ t("sales.voidAction") }}</button>
      </div>
    </aside>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { SaleRecord, SaleReceipt } from "../../../types";
import { displayStatus, fmtDate, fmtTime } from "../salesUtils";
import { useFocusTrap } from "../useFocusTrap";

const props = withDefaults(defineProps<{
  open: boolean;
  trapActive?: boolean;
  sale: SaleRecord | null;
  receipt: SaleReceipt | null;
  loading: boolean;
  error: string | null;
  currency: string;
  canRefund: boolean;
  canVoid: boolean;
  fmt: (n: number) => string;
}>(), { trapActive: true });
const emit = defineEmits<{ close: []; print: [sale: SaleRecord]; refund: [sale: SaleRecord]; void: [sale: SaleRecord]; retry: []; }>();
const { t, locale } = useI18n();
const panel = ref<HTMLElement | null>(null);

const status = computed(() => props.sale ? displayStatus(props.sale) : "completed");
const statusLabel = computed(() => {
  if (status.value === "voided") return t("sales.voided");
  if (status.value === "refunded") return t("sales.refunded");
  return t("sales.completed");
});
const receiptError = computed(() => props.error);

function methodLabel(method: string): string {
  if (method === "cash") return t("sales.methodCash");
  if (method === "card") return t("sales.methodCard");
  if (method === "credit") return t("sales.methodCredit");
  return method;
}

useFocusTrap(() => props.open && props.trapActive, panel);
</script>
