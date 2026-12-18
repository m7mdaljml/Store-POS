<template>
  <div class="panel dashboard-card">
    <div class="panel-head">
      <div>
        <div class="panel-title">{{ t("dashboard.salesOverview") }}</div>
        <div class="panel-subtitle">{{ subtitle }}</div>
      </div>
      <div class="segmented" role="group" :aria-label="t('dashboard.salesOverview')">
        <button
          v-for="option in periods"
          :key="option"
          type="button"
          :class="{ active: period === option }"
          @click="emit('update:period', option)"
        >
          {{ t(`dashboard.${option}`) }}
        </button>
      </div>
    </div>

    <div class="sales-chart">
      <svg
        viewBox="0 0 700 220"
        preserveAspectRatio="none"
        role="img"
        :aria-label="t('dashboard.salesOverview')"
      >
        <defs>
          <linearGradient id="sales-area-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              :style="{
                stopColor: 'var(--pos-accent-from)',
                stopOpacity: 'var(--pos-chart-fill-opacity)',
              }"
            />
            <stop offset="1" :style="{ stopColor: 'var(--pos-accent)' }" stop-opacity="0" />
          </linearGradient>
        </defs>
        <g class="chart-grid">
          <line class="chart-grid-line" x1="0" y1="40" x2="700" y2="40" />
          <line class="chart-grid-line" x1="0" y1="95" x2="700" y2="95" />
          <line class="chart-grid-line" x1="0" y1="150" x2="700" y2="150" />
          <line class="chart-grid-line" x1="0" y1="205" x2="700" y2="205" />
        </g>
        <path class="chart-area" :d="areaPath" />
        <path class="chart-line" :d="linePath" vector-effect="non-scaling-stroke" />
      </svg>
      <div v-if="empty" class="chart-empty">{{ t("dashboard.noSalesYet") }}</div>
    </div>

    <div class="chart-labels" dir="ltr">
      <span v-for="label in xLabels" :key="label">{{ label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { DashboardSeriesPoint } from "../types";

type Period = "today" | "week" | "month";

const props = defineProps<{
  points: DashboardSeriesPoint[];
  period: Period;
}>();
const emit = defineEmits<{
  (event: "update:period", period: Period): void;
}>();

const { t, locale } = useI18n();
const periods: Period[] = ["today", "week", "month"];

const subtitle = computed(() =>
  t(
    props.period === "today"
      ? "dashboard.revenueByHour"
      : props.period === "week"
        ? "dashboard.revenueByDay"
        : "dashboard.revenueByDate",
  ),
);

const empty = computed(() => props.points.every((point) => point.revenue <= 0));

const chartPoints = computed(() => {
  const values = props.points.map((point) => Math.max(0, point.revenue));
  const max = Math.max(...values, 0);
  const count = Math.max(values.length, 1);
  return values.map((value, index) => ({
    x: count === 1 ? 0 : (index / (count - 1)) * 700,
    y: max <= 0 ? 180 : 205 - (value / max) * 165,
  }));
});

const linePath = computed(() => {
  const points = chartPoints.value;
  if (!points.length) return "M0,180 L700,180";
  if (points.length === 1) return `M0,${points[0].y} L700,${points[0].y}`;
  let path = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const middle = (previous.x + current.x) / 2;
    path += ` C${middle.toFixed(1)},${previous.y.toFixed(1)} ${middle.toFixed(1)},${current.y.toFixed(1)} ${current.x.toFixed(1)},${current.y.toFixed(1)}`;
  }
  return path;
});

const areaPath = computed(() => `${linePath.value} L700,220 L0,220 Z`);

const xLabels = computed(() => {
  const labels = props.points.map((point) => point.label);
  if (props.period === "today") {
    return ["9 AM", "11 AM", "1 PM", "3 PM", "5 PM", "7 PM"];
  }
  if (!labels.length) return [];
  const indexes = [0, 0.2, 0.4, 0.6, 0.8, 1].map((fraction) =>
    Math.min(labels.length - 1, Math.round(fraction * (labels.length - 1))),
  );
  return [...new Set(indexes)].map((index) => {
    const date = new Date(`${labels[index]}T12:00:00`);
    if (Number.isNaN(date.getTime())) return labels[index];
    return date.toLocaleDateString(locale.value === "ar" ? "ar" : "en-US", {
      day: "numeric",
      month: "short",
    });
  });
});
</script>
