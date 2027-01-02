<template>
  <div class="panel dashboard-card inventory-health">
    <div class="panel-title">{{ t("dashboard.inventoryHealth") }}</div>
    <div class="inventory-body">
      <svg class="donut" viewBox="0 0 36 36" role="img" :aria-label="`${percentage}%`">
        <circle class="donut-track" cx="18" cy="18" r="14" fill="none" stroke-width="3.6" />
        <circle
          class="donut-value"
          cx="18"
          cy="18"
          r="14"
          fill="none"
          stroke-width="3.6"
          :stroke-dasharray="`${(percentage / 100) * circumference} ${circumference}`"
        />
        <text
          x="18"
          y="18"
          text-anchor="middle"
          dominant-baseline="central"
          class="donut-label"
          dir="ltr"
        >
          {{ percentage }}%
        </text>
      </svg>
      <div class="inv-stats">
        <div>
          <div class="inv-stat-label">{{ t("dashboard.totalProducts") }}</div>
          <div class="inv-stat-value" dir="ltr">{{ totalProducts }}</div>
        </div>
        <div>
          <div class="inv-stat-label">{{ t("common.active") }}</div>
          <div class="inv-stat-value" dir="ltr">{{ activeProducts }}</div>
        </div>
        <div>
          <div class="inv-stat-label">{{ t("dashboard.unitsOnHand") }}</div>
          <div class="inv-stat-value" dir="ltr">{{ unitsOnHand }}</div>
        </div>
        <div>
          <div class="inv-stat-label">{{ t("dashboard.low") }}</div>
          <div class="inv-stat-value warning" dir="ltr">{{ lowCount }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps<{
  totalProducts: number;
  activeProducts: number;
  unitsOnHand: number;
  lowCount: number;
}>();

const { t } = useI18n();
const circumference = 2 * Math.PI * 14;

const percentage = computed(() => {
  if (props.activeProducts <= 0) return 0;
  const healthy = Math.max(0, props.activeProducts - props.lowCount);
  return Math.round((healthy / props.activeProducts) * 100);
});
</script>
