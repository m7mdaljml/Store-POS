<template>
  <svg
    class="kpi-spark"
    viewBox="0 0 64 28"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <polyline
      :points="points"
      fill="none"
      :stroke="trend === 'down' ? 'var(--pos-spark-down)' : 'var(--pos-spark-up)'"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  values: number[];
  trend: "up" | "down";
}>();

const points = computed(() => {
  const values = props.values.length ? props.values : [0, 0];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  return values
    .map((value, index) => {
      const x = values.length === 1 ? 0 : (index / (values.length - 1)) * 64;
      const y = range === 0 ? 14 : 24 - ((value - min) / range) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
});
</script>
