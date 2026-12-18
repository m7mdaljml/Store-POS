<template>
  <div class="kpi-card dashboard-card">
    <div class="kpi-top">
      <span class="kpi-icon"><i class="bi" :class="icon"></i></span>
      <Sparkline
        v-if="spark && spark.length"
        :values="spark"
        :trend="trend === 'down' ? 'down' : 'up'"
      />
    </div>
    <div class="kpi-label">{{ label }}</div>
    <div class="kpi-value" dir="ltr">{{ value }}</div>
    <div class="kpi-delta">
      <span v-if="trend && delta" class="delta-chip" :class="trend">
        <span aria-hidden="true">{{ trend === "down" ? "▼" : "▲" }}</span>
        <span dir="ltr">{{ delta }}</span>
      </span>
      <span v-else-if="chip" class="delta-chip neutral" dir="ltr">{{ chip }}</span>
      <span v-if="caption" class="delta-caption">{{ caption }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import Sparkline from "./Sparkline.vue";

withDefaults(
  defineProps<{
    icon: string;
    label: string;
    value: string;
    trend?: "up" | "down" | "neutral";
    delta?: string;
    caption?: string;
    chip?: string;
    spark?: number[];
  }>(),
  {
    trend: undefined,
    delta: "",
    caption: "",
    chip: "",
    spark: () => [],
  },
);
</script>
