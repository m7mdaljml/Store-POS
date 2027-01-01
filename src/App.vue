<template>
  <div
    id="app-shell-root"
    class="app-shell-root"
    :class="{ 'co-focus': route.name === 'checkout' }"
  >
    <AppLoader />
    <ToastHost />
    <ConfirmHost />
    <div
      class="app-shell"
      :class="{
        'sidebar-hidden': !showShell,
        'sidebar-collapsed': sidebarCollapsed,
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
          :is-dark="isDark"
          :locale-code="localeCode"
          :controls-disabled="loader.isSwitching.value"
          @toggle-sidebar="toggleSidebar"
          @toggle-theme="onToggleTheme"
          @toggle-language="onToggleLanguage"
          @logout="onLogout"
          @close="closeApp()"
        />

        <main class="content">
          <RouterView />
        </main>

        <footer class="app-footer">
          &copy; {{ new Date().getFullYear() }} Mohammad Aljamal &dash; All
          Rights Reserved &dash; v{{ appVersion }}
        </footer>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useSettingsStore } from "./stores/settings";
import { useCatalogStore } from "./stores/catalog";
import { startAutoBackup } from "./composables/useAutoBackup";
import { useAppLoader, LOADER_MIN_MS_START } from "./composables/useAppLoader";
import ToastHost from "./components/ToastHost.vue";
import ConfirmHost from "./components/ConfirmHost.vue";
import Sidebar from "./components/Sidebar.vue";
import Topbar from "./components/Topbar.vue";
import AppLoader from "./components/AppLoader.vue";
import { loadBaseCurrencySymbol } from "./lib/currency";
import { useShellControls, tickClock } from "./composables/useShellControls";

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const {
  auth,
  clock,
  isDark,
  localeCode,
  roleLabel,
  navSections,
  closeApp,
  onToggleTheme,
  onToggleLanguage,
  onLogout,
} = useShellControls();
const settings = useSettingsStore();
const catalog = useCatalogStore();
const loader = useAppLoader();

const appVersion = __APP_VERSION__;
const collapsed = ref(false);
const mobileNavOpen = ref(false);
const isNarrow = ref(false);
let timer: number | undefined;

const showShell = computed(
  () => route.name !== "login" && route.name !== "change-password",
);

const sidebarCollapsed = computed(
  () => collapsed.value || (isNarrow.value && !mobileNavOpen.value),
);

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

function syncAnimationState(): void {
  document.documentElement.classList.toggle(
    "animations-paused",
    document.hidden,
  );
}

async function dismissStartupSplash(): Promise<void> {
  const splash = document.getElementById("splash");
  if (!splash) return;
  const appRoot = document.getElementById("app");
  const shownAt = (window as any).__splashShownAt ?? performance.now();
  // Let the freshly rendered UI settle before revealing it.
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  const elapsed = performance.now() - shownAt;
  const remaining = Math.max(0, LOADER_MIN_MS_START - elapsed);
  if (remaining > 0)
    await new Promise<void>((r) => window.setTimeout(r, remaining));
  const releaseApp = () => {
    if (!appRoot) return;
    appRoot.removeAttribute("inert");
    appRoot.removeAttribute("aria-hidden");
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    splash.remove();
    releaseApp();
    return;
  }
  splash.classList.add("is-leaving");
  await new Promise<void>((resolve) => {
    const done = () => resolve();
    splash.addEventListener("animationend", done, { once: true });
    window.setTimeout(done, 500);
  });
  splash.remove();
  releaseApp();
}

onMounted(async () => {
  updateNarrow();
  window.addEventListener("resize", updateNarrow);
  document.addEventListener("visibilitychange", syncAnimationState);
  syncAnimationState();
  tickClock();
  timer = window.setInterval(tickClock, 1000);
  try {
    await auth.verifySession();
    if (auth.isAuthenticated && !auth.mustChangePassword) {
      await Promise.allSettled([
        settings.load(),
        catalog.load(),
        loadBaseCurrencySymbol(),
      ]);
    }
  } finally {
    await dismissStartupSplash();
  }
  startAutoBackup();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateNarrow);
  document.removeEventListener("visibilitychange", syncAnimationState);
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
