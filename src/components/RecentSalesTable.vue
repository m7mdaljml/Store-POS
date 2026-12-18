<template>
  <div class="panel dashboard-card recent-sales-card">
    <div class="recent-sales-head">{{ t("dashboard.recentSales") }}</div>
    <div v-if="!sales.length" class="panel-empty">
      <i class="bi bi-receipt"></i>
      <span>{{ t("dashboard.noSalesYet") }}</span>
    </div>
    <div v-else class="table-scroll">
      <table class="recent-table">
        <thead>
          <tr>
            <th>{{ t("dashboard.order") }}</th>
            <th>{{ t("dashboard.customer") }}</th>
            <th>{{ t("dashboard.items") }}</th>
            <th>{{ t("dashboard.total") }}</th>
            <th>{{ t("dashboard.status") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="sale in sales"
            :key="sale.id"
            role="link"
            tabindex="0"
            @click="openSale(sale)"
            @keydown.enter="openSale(sale)"
            @keydown.space.prevent="openSale(sale)"
          >
            <td class="fw-semibold" dir="ltr">{{ sale.saleNo }}</td>
            <td>{{ sale.customer || t("dashboard.walkIn") }}</td>
            <td dir="ltr">{{ t("dashboard.itemsValue", { count: sale.itemCount }) }}</td>
            <td class="fw-semibold" dir="ltr">{{ fmt(sale.total) }}</td>
            <td>
              <span class="status-chip" :class="sale.status">
                {{ t(`dashboard.${sale.status}`) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { formatMoney } from "../lib/currency";
import type { DashboardRecentSale } from "../types";

defineProps<{
  sales: DashboardRecentSale[];
}>();

const router = useRouter();
const { t } = useI18n();

function fmt(value: number): string {
  return formatMoney(value);
}

function openSale(sale: DashboardRecentSale): void {
  void router.push({ name: "sales", query: { sale: sale.saleNo } });
}
</script>
