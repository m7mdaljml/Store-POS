<template>
  <header class="co-hd">
    <div v-if="openSession" class="co-reg op" role="status">
      <i></i>{{ t("checkout.registerOpenShort", { time: openedAtTime }) }}
      <button type="button" @click="$emit('close-register')">
        {{ t("checkout.closeRegister") }}
      </button>
    </div>
    <div v-else class="co-reg cl" role="status">
      <i></i>{{ t("checkout.registerClosedShort") }}
      <button type="button" @click="$emit('open-register')">
        {{ t("checkout.openRegister") }}
      </button>
    </div>

    <div class="co-srch">
      <span class="co-lead"><CheckoutIcon name="barcode" /></span>
      <input
        ref="inputEl"
        :value="search"
        type="search"
        autocomplete="off"
        :placeholder="t('checkout.searchProducts')"
        :aria-label="t('checkout.searchProducts')"
        @input="$emit('update:search', ($event.target as HTMLInputElement).value)"
        @keydown.enter.prevent="$emit('search-enter')"
        @keydown.esc="$emit('search-escape')"
      />
      <kbd class="co-kbd">F2</kbd>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import type { SaleSession } from "../../../types";

const props = defineProps<{
  openSession: SaleSession | null;
  search: string;
}>();

defineEmits<{
  "open-register": [];
  "close-register": [];
  "update:search": [value: string];
  "search-enter": [];
  "search-escape": [];
}>();

const { t, locale } = useI18n();
const inputEl = ref<HTMLInputElement | null>(null);

const openedAtTime = computed(() => {
  const raw = props.openSession?.openedAt;
  if (!raw) return "";
  const d = new Date(raw + (raw.includes("T") ? "" : "Z"));
  if (isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat(locale.value, {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
});

function focus(): void {
  inputEl.value?.focus();
}

defineExpose({ focus });
</script>
