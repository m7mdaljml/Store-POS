<template>
  <section class="co-catalog" aria-label="Products">
    <CategoryBar
      :active-tab="activeTab"
      :categories="categories"
      :categories-open="categoriesOpen"
      :query="query"
      @select="$emit('select-tab', $event)"
      @toggle-categories="$emit('toggle-categories')"
    />

    <div v-if="query.trim()" class="co-rinfo">
      {{ t("checkout.resultsFor", { count: resultsCount, q: query.trim() }) }}
    </div>

    <div class="co-wall">
      <ProductTile
        v-for="p in products"
        :key="p.id"
        :product="p"
        :qty="qtyFor(p.id)"
        :currency="currency"
        @add="$emit('add', p)"
        @inc="$emit('add', p)"
        @dec="$emit('dec', p)"
      />

      <div v-if="!products.length" class="co-nores">
        <CheckoutIcon name="search" />
        <b>{{ t("checkout.noMatchTitle") }}</b>
        <span>
          {{
            query.trim()
              ? t("checkout.noMatchBody", { q: query.trim() })
              : t("checkout.noProductsHere")
          }}
        </span>
        <button
          v-if="query.trim()"
          class="co-btn2"
          type="button"
          @click="$emit('clear-search')"
        >
          {{ t("checkout.clearSearch") }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import CheckoutIcon from "../CheckoutIcon.vue";
import CategoryBar from "./CategoryBar.vue";
import ProductTile from "./ProductTile.vue";
import type { Category, Product } from "../../../types";

defineProps<{
  products: Product[];
  categories: Category[];
  activeTab: string;
  categoriesOpen: boolean;
  query: string;
  resultsCount: number;
  currency: string;
  qtyFor: (productId: number) => number;
}>();

defineEmits<{
  "select-tab": [tab: string];
  "toggle-categories": [];
  "clear-search": [];
  add: [product: Product];
  dec: [product: Product];
}>();

const { t } = useI18n();
</script>
