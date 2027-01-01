<template>
  <div class="co-dpop" role="dialog" :aria-label="t('checkout.orderDiscount')">
    <div class="co-seg" role="group" :aria-label="t('checkout.discountType')">
      <button
        type="button"
        :class="{ on: type === 'fixed' }"
        @click="$emit('update:type', 'fixed')"
      >
        {{ t("checkout.fixedCurrency", { symbol: currency }) }}
      </button>
      <button
        type="button"
        :class="{ on: type === 'percent' }"
        @click="$emit('update:type', 'percent')"
      >
        {{ t("checkout.percent") }}
      </button>
    </div>

    <input
      ref="inputEl"
      :value="value"
      type="text"
      inputmode="decimal"
      :placeholder="t('checkout.discountValue')"
      :aria-label="t('checkout.discountValue')"
      @input="$emit('update:value', ($event.target as HTMLInputElement).value)"
      @keydown.enter.prevent="$emit('apply')"
    />

    <div class="co-pre">
      <button
        v-for="preset in presets"
        :key="preset"
        type="button"
        @click="$emit('update:value', String(preset))"
      >
        {{ preset }}{{ type === "percent" ? "%" : " " + currency }}
      </button>
    </div>

    <button class="co-ap" type="button" @click="$emit('apply')">
      {{ t("checkout.applyDiscount") }}
    </button>
    <div class="co-dnote">
      {{
        unlimited
          ? t("checkout.discountUnlimited")
          : t("checkout.discountLimited", { amount: fmtAmount(threshold) })
      }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { fmtAmount, type DiscountType } from "../checkoutMath";

const props = defineProps<{
  type: DiscountType;
  value: string;
  currency: string;
  unlimited: boolean;
  threshold: number;
}>();

const emit = defineEmits<{
  "update:type": [value: DiscountType];
  "update:value": [value: string];
  apply: [];
}>();

const { t } = useI18n();
const inputEl = ref<HTMLInputElement | null>(null);

const presets = computed(() => (props.type === "percent" ? [5, 10, 15] : [1, 2, 5]));

onMounted(() => inputEl.value?.focus());
</script>
