<template>
  <ToastHost />
  <ConfirmHost />
  <div
    class="app-shell"
    :class="{
      'sidebar-hidden': !showShell,
      'sidebar-open': showShell && isNarrow && mobileNavOpen,
      'login-shell': route.name === 'login',
    }"
  >
    <Sidebar
      v-if="showShell"
      :sections="navSections"
      :store-name="settings.storeName || t('app.storeName')"
      :store-logo="settings.storeLogo"
      :user="auth.user"
      :role-label="roleLabel"
      :collapsed="sidebarCollapsed"
    />
    <button
      v-if="showShell && isNarrow && mobileNavOpen"
      class="sidebar-scrim"
      type="button"
      :aria-label="t('app.close')"
      @click="mobileNavOpen = false"
    ></button>

    <div class="main-area">
      <Topbar
        :authenticated="auth.isAuthenticated"
        :login-route="route.name === 'login'"
        :collapsed="sidebarCollapsed"
        :clock="clock"
        :is-dark="theme.isDark"
        :locale-code="localeCode"
        @toggle-sidebar="toggleSidebar"
        @toggle-theme="theme.toggle()"
        @toggle-language="toggleLocale()"
        @logout="auth.logout()"
        @close="closeApp()"
      />

      <main class="content">
        <RouterView />
      </main>

      <footer class="app-footer">
        &copy; {{ new Date().getFullYear() }} Mohammad Aljamal &dash; All Rights
        Reserved &dash; v{{ appVersion }}
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useAuth } from "./composables/useAuth";
import { useSettingsStore } from "./stores/settings";
import { useCatalogStore } from "./stores/catalog";
import { useThemeStore } from "./stores/theme";
import { startAutoBackup } from "./composables/useAutoBackup";
import ToastHost from "./components/ToastHost.vue";
import ConfirmHost from "./components/ConfirmHost.vue";
import Sidebar from "./components/Sidebar.vue";
import Topbar from "./components/Topbar.vue";
import { toggleLocale } from "./i18n";
import { loadBaseCurrencySymbol } from "./lib/currency";
import type { SidebarNavItem } from "./types";

type NavItem = SidebarNavItem & {
  group?: "manage" | "system";
  adminOnly?: boolean;
  permission?: string;
};

const route = useRoute();
const router = useRouter();
const { t, locale: vueLocale } = useI18n();
const auth = useAuth();
const settings = useSettingsStore();
const catalog = useCatalogStore();
const theme = useThemeStore();

const appVersion = __APP_VERSION__;
const collapsed = ref(false);
const mobileNavOpen = ref(false);
const isNarrow = ref(false);
const clock = ref("");
let timer: number | undefined;

const showShell = computed(
  () => route.name !== "login" && route.name !== "change-password",
);

const localeCode = computed<"en" | "ar">(() =>
  vueLocale.value === "ar" ? "ar" : "en",
);

const roleLabel = computed(() =>
  auth.user?.roleName === "Admin" ? t("roles.admin") : t("roles.cashier"),
);

const sidebarCollapsed = computed(
  () => collapsed.value || (isNarrow.value && !mobileNavOpen.value),
);

const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [
    {
      to: "/",
      label: t("nav.dashboard"),
      icon: "bi-speedometer2",
      adminOnly: true,
    },
    {
      to: "/checkout",
      label: t("nav.checkout"),
      icon: "bi-basket",
      permission: "sales.checkout",
    },
    {
      to: "/sales",
      label: t("nav.sales"),
      icon: "bi-receipt",
      permission: "sales.void",
    },
    {
      to: "/products",
      label: t("nav.products"),
      icon: "bi-box-seam",
      permission: "inventory.view",
    },
    {
      to: "/stock",
      label: t("nav.stock"),
      icon: "bi-boxes",
      permission: "inventory.view",
    },
    {
      to: "/purchases",
      label: t("nav.purchases"),
      icon: "bi-truck",
      group: "manage",
      permission: "inventory.view",
    },
    {
      to: "/suppliers",
      label: t("nav.suppliers"),
      icon: "bi-person-lines-fill",
      group: "manage",
      permission: "expenses.manage",
    },
    {
      to: "/customers",
      label: t("nav.customers"),
      icon: "bi-people",
      group: "manage",
      adminOnly: true,
    },
    {
      to: "/expenses",
      label: t("nav.expenses"),
      icon: "bi-cash-coin",
      group: "manage",
      permission: "expenses.manage",
    },
    {
      to: "/withdrawals",
      label: t("nav.withdrawals"),
      icon: "bi-cash-stack",
      group: "manage",
      permission: "reports.view",
    },
    {
      to: "/reports",
      label: t("nav.reports"),
      icon: "bi-graph-up-arrow",
      group: "system",
      permission: "reports.view",
    },
    {
      to: "/users",
      label: t("nav.users"),
      icon: "bi-person-gear",
      group: "system",
      permission: "users.manage",
    },
    {
      to: "/logs",
      label: t("nav.logs"),
      icon: "bi-journal-text",
      group: "system",
      adminOnly: true,
    },
    {
      to: "/sessions",
      label: t("nav.sessions"),
      icon: "bi-clock-history",
      group: "system",
      permission: "reports.view",
    },
    {
      to: "/settings",
      label: t("nav.settings"),
      icon: "bi-gear",
      group: "system",
    },
  ];

  return items.filter((item) => {
    if (item.adminOnly) return auth.role === "Admin";
    if (item.permission) return auth.can(item.permission);
    return true;
  });
});

const navSections = computed(() => {
  const sections = [
    { items: navItems.value.filter((item) => !item.group) },
    {
      label: t("nav.manage"),
      items: navItems.value.filter((item) => item.group === "manage"),
    },
    {
      label: t("nav.system"),
      items: navItems.value.filter((item) => item.group === "system"),
    },
  ];
  return sections.filter((section) => section.items.length > 0);
});

function updateNarrow(): void {
  isNarrow.value = window.innerWidth <= 1199;
  if (!isNarrow.value) mobileNavOpen.value = false;
}

function toggleSidebar(): void {
  if (isNarrow.value) {
    mobileNavOpen.value = !mobileNavOpen.value;
    return;
  }
  collapsed.value = !collapsed.value;
}

function tick(): void {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
  clock.value = `${date} · ${time}`;
}

function closeApp(): void {
  getCurrentWindow().close();
}

onMounted(async () => {
  updateNarrow();
  window.addEventListener("resize", updateNarrow);
  tick();
  timer = window.setInterval(tick, 1000);
  await auth.verifySession();
  if (auth.isAuthenticated && !auth.mustChangePassword) {
    await Promise.allSettled([
      settings.load(),
      catalog.load(),
      loadBaseCurrencySymbol(),
    ]);
  }
  startAutoBackup();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateNarrow);
  if (timer) window.clearInterval(timer);
});

watch(
  () => auth.isAuthenticated,
  (authenticated) => {
    if (authenticated && !auth.mustChangePassword) {
      void settings.load().catch(() => {});
      void catalog.load().catch(() => {});
      void loadBaseCurrencySymbol();
    } else if (!authenticated && route.name !== "login") {
      router.push({ name: "login" });
    }
  },
);

watch(
  () => auth.mustChangePassword,
  (mustChange) => {
    if (!mustChange && auth.isAuthenticated) {
      void settings.load().catch(() => {});
      void catalog.load().catch(() => {});
      void loadBaseCurrencySymbol();
    }
  },
);

watch(
  () => route.fullPath,
  () => {
    mobileNavOpen.value = false;
  },
);
</script>
