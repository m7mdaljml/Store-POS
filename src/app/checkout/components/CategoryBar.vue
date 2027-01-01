<template>
  <div class="co-crow" :class="{ col: !categoriesOpen }" id="crow">
    <button
      class="co-tgb"
      type="button"
      :aria-expanded="categoriesOpen"
      aria-controls="chips"
      @click="$emit('toggle-categories')"
    >
      <CheckoutIcon name="chev" />{{ t("checkout.categories") }}
    </button>
    <div class="co-chips" id="chips" role="tablist">
      <button
        class="co-chip"
        :class="{ on: activeTab === 'quick' && !query }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'quick' && !query"
        @click="$emit('select', 'quick')"
      >
        <CheckoutIcon name="star" />{{ t("checkout.quick") }}
      </button>
      <button
        class="co-chip"
        :class="{ on: activeTab === 'all' && !query }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'all' && !query"
        @click="$emit('select', 'all')"
      >
        {{ t("checkout.all") }}
      </button>
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="co-chip"
        :class="{ on: activeTab === cat.name && !query }"
        type="button"
        role="tab"
        :aria-selected="activeTab === cat.name && !query"
        @click="$emit('select', cat.name)"
      >
        {{ cat.name }}
      </button>
    </div>
    <span class="co-cur" aria-live="polite">{{ currentLabel }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import type { Category } from "../../../types";

const props = defineProps<{
  activeTab: string;
  categories: Category[];
  categoriesOpen: boolean;
  query: string;
}>();

defineEmits<{
  select: [tab: string];
  "toggle-categories": [];
}>();

const { t } = useI18n();

const currentLabel = computed(() => {
  if (props.query.trim()) return t("checkout.searchResults");
  if (props.activeTab === "quick") return t("checkout.quick");
  if (props.activeTab === "all") return t("checkout.all");
  return props.activeTab;
});
</script>
