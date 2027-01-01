<template>
  <aside class="co-ticket pay-full" aria-label="Payment">
    <div class="co-phd">
      <button class="co-back" type="button" :aria-label="t('checkout.backToTicket')" @click="$emit('back')">
        <CheckoutIcon name="back" />
      </button>
      <h2>{{ t("checkout.payment") }}</h2>
    </div>

    <div class="co-due">
      <span>{{ t("checkout.amountDue") }}</span>
      <b>{{ fmtAmount(due) }} {{ currency }}</b>
    </div>

    <div class="co-pbody">
      <div class="co-seg" role="group" :aria-label="t('checkout.payment')">
        <button
          type="button"
          :class="{ on: method === 'cash' }"
          @click="$emit('update:method', 'cash')"
        >
          {{ t("checkout.cash") }}
        </button>
        <button
          type="button"
          :class="{ on: method === 'card' }"
          @click="$emit('update:method', 'card')"
        >
          {{ t("checkout.card") }}
        </button>
      </div>

      <template v-if="method === 'cash'">
        <div class="co-tend">
          <span>{{ t("checkout.cashReceived") }}</span>
          <span class="co-big">{{ cashReceived || "0" }}</span>
        </div>

        <div class="co-qa" :aria-label="t('checkout.quickCashAria')">
          <button
            v-for="(amt, i) in amounts"
            :key="amt"
            type="button"
            @click="$emit('update:cashReceived', fmtAmount(amt))"
          >
            {{ i === 0 ? t("checkout.exact") : Math.round(amt) }}
          </button>
        </div>

        <div class="co-numpad">
          <button
            v-for="key in KEYS"
            :key="key"
            type="button"
            :aria-label="key === 'bk' ? t('checkout.backspace') : undefined"
            @click="$emit('key', key)"
          >
            <CheckoutIcon v-if="key === 'bk'" name="bk" />
            <template v-else>{{ key }}</template>
          </button>
        </div>

        <div
          class="co-chg"
          :class="!cashReceived ? 'idle' : change >= -0.0005 ? 'okc' : 'no2'"
        >
          <span>{{ !cashReceived || change >= -0.0005 ? t("checkout.changeDue") : t("checkout.stillToPay") }}</span>
          <b>{{ cashReceived ? fmtAmount(Math.abs(change)) : "&ndash;" }}</b>
        </div>
      </template>

      <div v-else class="co-cardbox">
        <CheckoutIcon name="card" />
        <b>{{ t("checkout.card") }}</b>
        <span>{{ t("checkout.cardPaymentHint") }}</span>
      </div>
    </div>

    <div class="co-pfoot">
      <div class="co-sw">
        <span>{{ t("checkout.printReceiptAfter") }}</span>
        <button
          type="button"
          role="switch"
          :aria-checked="printReceipt"
          :aria-label="t('checkout.printReceiptAfter')"
          @click="$emit('update:printReceipt', !printReceipt)"
        ></button>
      </div>
      <button
        class="co-charge go"
        type="button"
        :disabled="!canComplete || committing"
        @click="$emit('complete')"
      >
        {{ t("checkout.completeSale") }} <kbd class="co-kbd">Enter</kbd>
        <span class="co-amt">{{ fmtAmount(due) }} {{ currency }}</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import { fmtAmount, quickCashAmounts } from "../checkoutMath";
import type { PaymentMethod } from "../useCheckoutSession";

const props = defineProps<{
  due: number;
  currency: string;
  method: PaymentMethod;
  cashReceived: string;
  printReceipt: boolean;
  committing: boolean;
}>();

defineEmits<{
  back: [];
  "update:method": [method: PaymentMethod];
  "update:cashReceived": [value: string];
  "update:printReceipt": [value: boolean];
  complete: [];
  key: [key: string];
}>();

const { t } = useI18n();
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "bk"];
const amounts = computed(() => quickCashAmounts(props.due));
const tendered = computed(() => parseFloat(props.cashReceived || "0") || 0);
const change = computed(() => tendered.value - props.due);
const canComplete = computed(
  () => props.method === "card" || tendered.value + 0.0005 >= props.due,
);
</script>
