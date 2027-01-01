<template>
  <button class="co-sheetbar" type="button" @click="$emit('open')">
    <CheckoutIcon name="cart" />
    <span>{{ t("checkout.cart") }}</span>
    <span class="co-amt">{{ fmtAmount(total) }} {{ currency }}</span>
  </button>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import { fmtAmount } from "../checkoutMath";

defineProps<{ total: number; currency: string }>();
defineEmits<{ open: [] }>();

const { t } = useI18n();
</script>
