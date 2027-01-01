<template>
  <aside class="co-ticket done-full" aria-label="Sale completed">
    <div class="co-done">
      <div class="co-okr">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      <h2>{{ t("checkout.saleCompletedTitle") }}</h2>
      <p>
        {{
          t("checkout.saleSummaryLine", {
            saleNo,
            total: fmtAmount(total),
            currency,
            method: t(method === "cash" ? "checkout.cash" : "checkout.card"),
          })
        }}
      </p>
      <div v-if="method === 'cash' && change > 0.0005" class="co-dchg">
        <span>{{ t("checkout.changeDue") }}</span>
        <b>{{ fmtAmount(change) }}</b>
      </div>
      <p v-if="printReceipt">
        <CheckoutIcon name="print" />{{ t("checkout.receiptSent") }}
      </p>
      <div class="co-dact">
        <button class="co-btn2" type="button" @click="$emit('print-again')">
          {{ t("checkout.printAgain") }}
        </button>
        <button class="co-charge go" type="button" @click="$emit('new-sale')">
          {{ t("checkout.newSale") }} <kbd class="co-kbd">Enter</kbd>
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import { fmtAmount } from "../checkoutMath";
import type { PaymentMethod } from "../useCheckoutSession";

defineProps<{
  saleNo: string;
  total: number;
  change: number;
  method: PaymentMethod;
  currency: string;
  printReceipt: boolean;
}>();
defineEmits<{ "print-again": []; "new-sale": [] }>();

const { t } = useI18n();
</script>
