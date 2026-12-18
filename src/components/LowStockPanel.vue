<template>
  <div class="panel dashboard-card low-stock-panel">
    <div class="panel-head">
      <div class="panel-title-row">
        <span class="panel-dot"></span>
        <span class="panel-title">{{ t("dashboard.lowStockAlerts") }}</span>
      </div>
      <RouterLink to="/stock" class="pos-btn">
        <i class="bi bi-boxes"></i>
        <span>{{ t("dashboard.goToStock") }}</span>
      </RouterLink>
    </div>

    <div v-if="!loaded" class="panel-empty">
      <i class="bi bi-hourglass-split"></i>
      <span>{{ t("common.loading") }}</span>
    </div>
    <div v-else-if="!items.length" class="panel-empty">
      <i class="bi bi-check2-circle"></i>
      <span>{{ t("dashboard.noLowStock") }}</span>
    </div>
    <div v-else class="low-stock-list">
      <div v-for="product in items" :key="product.id" class="low-stock-row">
        <div class="low-stock-label">
          <span class="low-stock-name" :title="product.name">{{ product.name }}</span>
          <span
            class="low-stock-qty"
            :class="critical(product) ? 'critical' : 'warning'"
            dir="ltr"
          >
            {{ t("dashboard.left", { count: product.stock_qty }) }}
          </span>
        </div>
        <div
          class="stock-bar"
          role="progressbar"
          :aria-valuenow="product.stock_qty"
          :aria-valuemin="0"
          :aria-valuemax="product.reorder_level"
          :aria-label="product.name"
        >
          <span
            :class="critical(product) ? 'critical' : 'warning'"
            :style="{ width: `${percentage(product)}%` }"
          ></span>
        </div>
      </div>
    </div>

    <div class="panel-hint">{{ t("dashboard.reorderHint") }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import type { Product } from "../types";

const props = defineProps<{
  products: Product[];
  loaded: boolean;
}>();

const { t } = useI18n();

const items = computed(() =>
  props.products
    .filter(
      (product) =>
        product.is_active === 1 &&
        product.reorder_level > 0 &&
        product.stock_qty <= product.reorder_level,
    )
    .sort((a, b) => {
      const aRatio = a.stock_qty / Math.max(a.reorder_level, 1);
      const bRatio = b.stock_qty / Math.max(b.reorder_level, 1);
      return aRatio - bRatio;
    })
    .slice(0, 5),
);

function critical(product: Product): boolean {
  return product.stock_qty <= product.reorder_level * 0.15;
}

function percentage(product: Product): number {
  return Math.min(100, Math.max(0, (product.stock_qty / product.reorder_level) * 100));
}
</script>
