<template>
  <div class="dashboard-page">
    <div class="dashboard-header">
      <div>
        <h1 class="dashboard-title">{{ greeting }}</h1>
        <p class="dashboard-subtitle">{{ t("dashboard.greetingSubtitle") }}</p>
      </div>
      <RouterLink to="/checkout" class="pos-btn primary">
        <i class="bi bi-plus-lg"></i>
        <span>{{ t("dashboard.newSale") }}</span>
      </RouterLink>
    </div>

    <section class="kpi-grid">
      <KpiCard
        :icon="'bi-cash-stack'"
        :label="t('dashboard.todayRevenue')"
        :value="fmt(kpi.revenue)"
        :trend="revenueTrend.trend"
        :delta="revenueTrend.delta"
        :caption="t('dashboard.vsYesterday')"
        :spark="kpi.hourly.map((point) => point.revenue)"
      />
      <KpiCard
        :icon="'bi-receipt'"
        :label="t('dashboard.todayOrders')"
        :value="String(kpi.orders)"
        :trend="ordersTrend.trend"
        :delta="ordersTrend.delta"
        :caption="t('dashboard.vsYesterday')"
        :spark="kpi.hourly.map((point) => point.orders)"
      />
      <KpiCard
        :icon="'bi-graph-up-arrow'"
        :label="t('dashboard.avgTicket')"
        :value="fmt(kpi.avgTicket)"
        :trend="avgTicketTrend.trend"
        :delta="avgTicketTrend.delta"
        :caption="t('dashboard.vsYesterday')"
        :spark="hourlyAverage"
      />
      <KpiCard
        :icon="'bi-calendar-month'"
        :label="t('dashboard.thisMonth')"
        :value="fmt(kpi.monthRevenue)"
        :trend="monthTrend.trend"
        :delta="monthTrend.delta"
        :caption="t('dashboard.vsLastMonth')"
        :spark="kpi.daily.map((point) => point.revenue)"
      />
      <KpiCard
        :icon="'bi-percent'"
        :label="t('dashboard.todayTaxes')"
        :value="fmt(kpi.todayTaxes)"
        :chip="t('dashboard.vat', { rate: kpi.taxRate })"
        :spark="kpi.hourly.map((point) => point.revenue)"
      />
    </section>

    <section class="dashboard-split">
      <SalesChart
        :points="chartPoints"
        :period="period"
        @update:period="period = $event"
      />
      <LowStockPanel :products="catalog.products" :loaded="catalog.loaded" />
    </section>

    <section class="dashboard-split">
      <RecentSalesTable :sales="kpi.recentSales" />
      <InventoryHealth
        :total-products="totalProducts"
        :active-products="activeProducts"
        :units-on-hand="unitsOnHand"
        :low-count="lowStock.length"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { invoke } from "@tauri-apps/api/core";
import KpiCard from "../../components/KpiCard.vue";
import SalesChart from "../../components/SalesChart.vue";
import LowStockPanel from "../../components/LowStockPanel.vue";
import RecentSalesTable from "../../components/RecentSalesTable.vue";
import InventoryHealth from "../../components/InventoryHealth.vue";
import { useAuth } from "../../composables/useAuth";
import { useCatalogStore } from "../../stores/catalog";
import { formatMoney } from "../../lib/currency";
import type { DashboardKpis } from "../../types";

type Period = "today" | "week" | "month";
type Trend = "up" | "down" | "neutral";

interface TrendInfo {
  trend: Trend;
  delta: string;
}

const catalog = useCatalogStore();
const auth = useAuth();
const { t } = useI18n();

const emptyKpis: DashboardKpis = {
  revenue: 0,
  orders: 0,
  avgTicket: 0,
  monthRevenue: 0,
  todayTaxes: 0,
  yesterdayRevenue: 0,
  yesterdayOrders: 0,
  lastMonthRevenue: 0,
  taxRate: 0,
  hourly: [],
  daily: [],
  monthly: [],
  recentSales: [],
};

const kpi = ref<DashboardKpis>(emptyKpis);
const period = ref<Period>("today");

const username = computed(() => auth.user?.username ?? t("nav.dashboard"));

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return t("dashboard.greetingMorning", { username: username.value });
  if (hour < 18) return t("dashboard.greetingAfternoon", { username: username.value });
  return t("dashboard.greetingEvening", { username: username.value });
});

const chartPoints = computed(() => {
  if (period.value === "week") return kpi.value.daily;
  if (period.value === "month") return kpi.value.monthly;
  return kpi.value.hourly;
});

const hourlyAverage = computed(() =>
  kpi.value.hourly.map((point) =>
    point.orders > 0 ? point.revenue / point.orders : 0,
  ),
);

const lowStock = computed(() =>
  catalog.products.filter(
    (product) =>
      product.is_active === 1 &&
      product.reorder_level > 0 &&
      product.stock_qty <= product.reorder_level,
  ),
);
const totalProducts = computed(() => catalog.products.length);
const activeProducts = computed(
  () => catalog.products.filter((product) => product.is_active === 1).length,
);
const unitsOnHand = computed(() =>
  catalog.products.reduce((sum, product) => sum + product.stock_qty, 0),
);

const yesterdayAverage = computed(() =>
  kpi.value.yesterdayOrders > 0
    ? kpi.value.yesterdayRevenue / kpi.value.yesterdayOrders
    : 0,
);

const revenueTrend = computed(() =>
  change(kpi.value.revenue, kpi.value.yesterdayRevenue),
);
const ordersTrend = computed(() =>
  change(kpi.value.orders, kpi.value.yesterdayOrders),
);
const avgTicketTrend = computed(() =>
  change(kpi.value.avgTicket, yesterdayAverage.value),
);
const monthTrend = computed(() =>
  change(kpi.value.monthRevenue, kpi.value.lastMonthRevenue),
);

function change(current: number, previous: number): TrendInfo {
  const value =
    previous > 0
      ? ((current - previous) / previous) * 100
      : current > 0
        ? 100
        : 0;
  const rounded = Math.abs(value).toFixed(1).replace(/\.0$/, "");
  return {
    trend: value > 0 ? "up" : value < 0 ? "down" : "neutral",
    delta: `${value > 0 ? "+" : ""}${rounded}%`,
  };
}

function fmt(value: number): string {
  return formatMoney(value);
}

async function loadKpis(): Promise<void> {
  try {
    kpi.value = await invoke<DashboardKpis>("dashboard_kpis");
  } catch {
    kpi.value = emptyKpis;
  }
}

onMounted(async () => {
  await Promise.allSettled([catalog.load(), loadKpis()]);
});
</script>
