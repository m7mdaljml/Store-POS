<template>
  <div
    class="co-tile"
    :class="{ has: qty > 0, out: outOfStock }"
    :style="{ '--h': hue }"
  >
    <button
      class="co-tap"
      type="button"
      :disabled="outOfStock"
      :title="outOfStock ? t('checkout.oosBadge') : t('checkout.clickToAdd')"
      @click="$emit('add')"
    >
      <span class="co-mono">
        <img v-if="product.image_path" :src="imageUrl" :alt="product.name" />
        <template v-else>{{ initials }}</template>
        <span v-if="stockLabel" class="co-st" :class="stockClass">
          {{ stockLabel }}
        </span>
        <span v-if="qty > 0" class="co-qb co-mono">{{ qty }}</span>
      </span>
      <span class="co-tn">{{ product.name }}</span>
      <span class="co-tp">{{ fmtAmount(price) }} <i>{{ currency }}</i></span>
    </button>

    <div v-if="outOfStock" class="co-act dis">
      {{ t("checkout.unavailable") }}
    </div>
    <div v-else-if="qty > 0" class="co-stp">
      <button
        type="button"
        :aria-label="t('checkout.decreaseItem', { name: product.name })"
        @click="$emit('dec')"
      >
        <CheckoutIcon name="minus" />
      </button>
      <output>{{ qty }}</output>
      <button
        type="button"
        :aria-label="t('checkout.increaseItem', { name: product.name })"
        @click="$emit('inc')"
      >
        <CheckoutIcon name="plus" />
      </button>
    </div>
    <button v-else class="co-act" type="button" @click="$emit('add')">
      <CheckoutIcon name="plus" />{{ t("checkout.add") }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import {
  fmtAmount,
  productHue,
  productInitials,
  sellWithTax,
  stockKind,
} from "../checkoutMath";
import type { Product } from "../../../types";

const props = defineProps<{
  product: Product;
  qty: number;
  currency: string;
}>();

defineEmits<{
  add: [];
  inc: [];
  dec: [];
}>();

const { t } = useI18n();

const outOfStock = computed(() => props.product.stock_qty <= 0);
const price = computed(() => sellWithTax(props.product.sell_price, props.product.tax_rate));
const initials = computed(() => productInitials(props.product.name));
const hue = computed(() => productHue(props.product.id));
const imageUrl = computed(() => convertFileSrc(props.product.image_path ?? ""));
const stockTag = computed(() =>
  stockKind(props.product.stock_qty, props.product.reorder_level || 10),
);
const stockLabel = computed(() => {
  if (stockTag.value === "out") return t("checkout.outOfStockShort");
  if (stockTag.value === "low") {
    return t("checkout.lowStock", { stock: props.product.stock_qty });
  }
  return "";
});
const stockClass = computed(() => stockTag.value);
</script>
