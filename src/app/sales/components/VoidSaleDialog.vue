<template>
  <div v-if="open && sale" class="sales-layer dl" @click.self="!busy && $emit('close')">
    <div class="sales-dialog" role="alertdialog" aria-modal="true" aria-labelledby="void-title" ref="panel">
      <div class="sales-gh">
        <span class="sales-ico danger" aria-hidden="true">
          <svg class="sales-i" viewBox="0 0 24 24"><path d="M12 3l10 18H2zM12 10v5M12 18v.01"/></svg>
        </span>
        <div class="sales-gh-copy">
          <h2 id="void-title">{{ t("sales.voidSaleTitle", { saleNo: sale.saleNo }) }}</h2>
          <p>{{ t("sales.voidBody", { saleNo: sale.saleNo, total: fmt(netTotal(sale)) + ' ' + currency }) }}</p>
        </div>
        <button class="sales-ib" type="button" :disabled="busy" :aria-label="t('common.close')" @click="$emit('close')">
          <svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>

      <div class="sales-gb">
        <div class="sales-sumc">
          <div><small>{{ t("common.total") }}</small><b class="sales-mono">{{ fmt(netTotal(sale)) }} {{ currency }}</b></div>
          <div><small>{{ t("sales.items") }}</small><b class="sales-mono">{{ sale.itemCount }}</b></div>
          <div><small>{{ t("sales.colDate") }}</small><b>{{ fmtDate(sale.createdAt, locale) }}</b></div>
        </div>

        <ul class="sales-cons">
          <li><svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/></svg><span>{{ t("sales.voidConsequenceStock") }}</span></li>
          <li v-if="sale.customerName"><svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 13h2"/></svg><span>{{ t("sales.voidConsequenceCredit") }}</span></li>
          <li class="danger"><svg class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2zM12 10v5M12 18v.01"/></svg><span>{{ t("sales.voidConsequenceFinal") }}</span></li>
        </ul>

        <div>
          <div class="sales-lab">{{ t("sales.reasonLabel") }}<span>{{ t("sales.optional") }}</span></div>
          <div class="sales-chips">
            <button v-for="r in reasons" :key="r" type="button" @click="pickReason(r)">{{ t(r) }}</button>
          </div>
          <textarea
            ref="reasonEl"
            class="sales-textarea"
            :value="reason"
            rows="3"
            :placeholder="t('sales.voidReasonPlaceholder')"
            :aria-label="t('sales.reasonLabel')"
            @input="$emit('update:reason', ($event.target as HTMLTextAreaElement).value)"
          ></textarea>
        </div>

        <div v-if="error" class="sales-inline-error" role="alert">{{ error }}</div>
      </div>

      <div class="sales-gf">
        <button class="sales-btn" type="button" :disabled="busy" @click="$emit('close')">{{ t("common.cancel") }}</button>
        <button class="sales-btn danger-fill" type="button" :disabled="!canSubmit || busy" @click="$emit('submit')">
          <span v-if="busy" class="sales-spin" aria-hidden="true"></span>
          <svg v-else class="sales-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
          {{ busy ? t("sales.voiding") : t("sales.voidConfirm") }}
        </button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import type { SaleRecord } from "../../../types";
import { fmtDate, netTotal } from "../salesUtils";
import { useFocusTrap } from "../useFocusTrap";

const props = defineProps<{
  open: boolean;
  sale: SaleRecord | null;
  reason: string;
  error: string;
  busy: boolean;
  canSubmit: boolean;
  currency: string;
  fmt: (n: number) => string;
}>();
const emit = defineEmits<{ close: []; submit: []; "update:reason": [v: string] }>();
const { t, locale } = useI18n();
const panel = ref<HTMLElement | null>(null);
const reasonEl = ref<HTMLTextAreaElement | null>(null);

const reasons = [
  "sales.reasonReturned",
  "sales.reasonDamaged",
  "sales.reasonWrongItem",
  "sales.reasonDuplicate",
];

function pickReason(key: string) {
  emit("update:reason", t(key));
  reasonEl.value?.focus();
}

useFocusTrap(() => props.open, panel, reasonEl);
</script>
