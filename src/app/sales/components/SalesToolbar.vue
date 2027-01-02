<template>
  <div class="sales-tools">
    <div class="sales-srch">
      <span class="sales-srch-lead" aria-hidden="true">
        <svg class="sales-i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      </span>
      <input
        data-sales-search
        class="sales-input"
        type="search"
        autocomplete="off"
        :value="search"
        :placeholder="t('sales.searchPlaceholder')"
        :aria-label="t('sales.searchPlaceholder')"
        @input="$emit('update:search', ($event.target as HTMLInputElement).value)"
      />
      <kbd class="sales-kbd" aria-hidden="true">/</kbd>
    </div>

    <div class="sales-seg" role="group" :aria-label="t('sales.filterStatusAria')">
      <button
        v-for="opt in options"
        :key="opt.value"
        type="button"
        :class="{ on: filter === opt.value }"
        :aria-pressed="filter === opt.value"
        @click="$emit('update:filter', opt.value)"
      >
        {{ t(opt.labelKey) }}
        <span class="sales-seg-count">{{ opt.count }}</span>
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { SalesStatusFilter } from "../salesUtils";

const props = defineProps<{
  search: string;
  filter: SalesStatusFilter;
  counts: { all: number; completed: number; voided: number; refunded: number };
}>();
defineEmits<{
  "update:search": [value: string];
  "update:filter": [value: SalesStatusFilter];
}>();
const { t } = useI18n();

const options = computed(() => [
  { value: "all" as const, labelKey: "common.all", count: props.counts.all },
  { value: "completed" as const, labelKey: "sales.completed", count: props.counts.completed },
  { value: "voided" as const, labelKey: "sales.voided", count: props.counts.voided },
  { value: "refunded" as const, labelKey: "sales.refunded", count: props.counts.refunded },
]);
</script>
