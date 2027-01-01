import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useAuth } from "./useAuth";
import { useAppLoader } from "./useAppLoader";
import { useThemeStore } from "../stores/theme";
import { toggleLocale } from "../i18n";
import type { SidebarNavItem } from "../types";

type NavItem = SidebarNavItem & {
  group?: "manage" | "system";
  adminOnly?: boolean;
  permission?: string;
};

/** Shared live clock (single interval owned by App.vue). */
export const clock = ref("");

export function tickClock(): void {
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

export function useShellControls() {
  const route = useRoute();
  const router = useRouter();
  const { t, locale: vueLocale } = useI18n();
  const auth = useAuth();
  const theme = useThemeStore();
  const loader = useAppLoader();

  const isDark = computed(() => theme.isDark);
  const localeCode = computed<"en" | "ar">(() =>
    vueLocale.value === "ar" ? "ar" : "en",
  );
  const roleLabel = computed(() =>
    auth.user?.roleName === "Admin" ? t("roles.admin") : t("roles.cashier"),
  );

  const navItems = computed<NavItem[]>(() => {
    const items: NavItem[] = [
      {
        to: "/",
        label: t("nav.dashboard"),
        icon: "dash",
        adminOnly: true,
      },
      {
        to: "/checkout",
        label: t("nav.checkout"),
        icon: "cart",
        permission: "sales.checkout",
      },
      {
        to: "/sales",
        label: t("nav.sales"),
        icon: "receipt",
        permission: "sales.void",
      },
      {
        to: "/products",
        label: t("nav.products"),
        icon: "box",
        permission: "inventory.view",
      },
      {
        to: "/stock",
        label: t("nav.stock"),
        icon: "stack",
        permission: "inventory.view",
      },
      {
        to: "/purchases",
        label: t("nav.purchases"),
        icon: "truck",
        group: "manage",
        permission: "inventory.view",
      },
      {
        to: "/suppliers",
        label: t("nav.suppliers"),
        icon: "people",
        group: "manage",
        permission: "expenses.manage",
      },
      {
        to: "/customers",
        label: t("nav.customers"),
        icon: "user",
        group: "manage",
        adminOnly: true,
      },
      {
        to: "/expenses",
        label: t("nav.expenses"),
        icon: "card",
        group: "manage",
        permission: "expenses.manage",
      },
      {
        to: "/withdrawals",
        label: t("nav.withdrawals"),
        icon: "cash",
        group: "manage",
        permission: "reports.view",
      },
      {
        to: "/reports",
        label: t("nav.reports"),
        icon: "chart",
        group: "system",
        permission: "reports.view",
      },
      {
        to: "/users",
        label: t("nav.users"),
        icon: "userplus",
        group: "system",
        permission: "users.manage",
      },
      {
        to: "/logs",
        label: t("nav.logs"),
        icon: "log",
        group: "system",
        adminOnly: true,
      },
      {
        to: "/sessions",
        label: t("nav.sessions"),
        icon: "clock",
        group: "system",
        permission: "reports.view",
      },
      {
        to: "/settings",
        label: t("nav.settings"),
        icon: "gear",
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

  function closeApp(): void {
    getCurrentWindow().close();
  }

  function onToggleTheme(ev: MouseEvent): void {
    if (loader.isSwitching.value) return;
    const trigger =
      ev.currentTarget instanceof HTMLElement ? ev.currentTarget : null;
    void loader.runSwitch({
      trigger,
      apply: () => {
        theme.toggle();
      },
    });
  }

  function onToggleLanguage(ev: MouseEvent): void {
    if (loader.isSwitching.value) return;
    const trigger =
      ev.currentTarget instanceof HTMLElement ? ev.currentTarget : null;
    void loader.runSwitch({
      trigger,
      apply: () => {
        toggleLocale();
      },
    });
  }

  async function onLogout(ev: MouseEvent): Promise<void> {
    if (loader.isSwitching.value) return;
    const trigger =
      ev.currentTarget instanceof HTMLElement ? ev.currentTarget : null;
    await loader.runSwitch({
      trigger,
      restoreFocus: false,
      apply: async () => {
        auth.logout();
        if (route.name !== "login") await router.push({ name: "login" });
      },
      isReady: () => route.name === "login",
    });
  }

  return {
    auth,
    theme,
    loader,
    clock,
    isDark,
    localeCode,
    roleLabel,
    navItems,
    navSections,
    closeApp,
    onToggleTheme,
    onToggleLanguage,
    onLogout,
  };
}



