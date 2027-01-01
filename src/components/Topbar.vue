<template>
  <header class="topbar">
    <button
      v-if="authenticated"
      class="sidebar-toggle"
      type="button"
      :aria-label="collapsed ? t('app.expandSidebar') : t('app.collapseSidebar')"
      :title="collapsed ? t('app.expandSidebar') : t('app.collapseSidebar')"
      :aria-expanded="!collapsed"
      @click="emit('toggleSidebar')"
    >
      <AppIcon name="side" />
    </button>

    <div class="topbar-spacer"></div>
    <div class="topbar-date" dir="ltr">{{ clock }}</div>

    <button
      class="pos-btn icon-btn"
      type="button"
      :aria-label="
        isDark ? t('app.switchThemeLight') : t('app.switchThemeDark')
      "
      :title="isDark ? t('app.switchThemeLight') : t('app.switchThemeDark')"
      :disabled="controlsDisabled"
      :aria-disabled="controlsDisabled ? 'true' : undefined"
      @click="emit('toggleTheme', $event)"
    >
      <i class="bi" :class="isDark ? 'bi-sun' : 'bi-moon'"></i>
    </button>

    <button
      class="pos-btn"
      type="button"
      :aria-label="t('app.switchLanguage')"
      :title="t('app.switchLanguage')"
      :disabled="controlsDisabled"
      :aria-disabled="controlsDisabled ? 'true' : undefined"
      @click="emit('toggleLanguage', $event)"
    >
      <span dir="ltr">{{ localeCode === "ar" ? "AR" : "EN" }}</span>
    </button>

    <button
      v-if="authenticated"
      class="pos-btn"
      type="button"
      @click="emit('logout', $event)"
    >
      <i class="bi bi-box-arrow-right"></i>
      <span>{{ t("app.logout") }}</span>
    </button>
    <RouterLink v-else-if="!loginRoute" to="/login" class="pos-btn primary">
      <i class="bi bi-box-arrow-in-right"></i>
      <span>{{ t("app.login") }}</span>
    </RouterLink>

    <button class="pos-btn close-shift" type="button" @click="emit('close')">
      <i class="bi bi-x-lg"></i>
      <span>{{ authenticated ? t("app.closeShift") : t("app.close") }}</span>
    </button>
  </header>
</template>

<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import AppIcon from "./icons/AppIcon.vue";

defineProps<{
  authenticated: boolean;
  loginRoute: boolean;
  collapsed: boolean;
  clock: string;
  isDark: boolean;
  localeCode: "en" | "ar";
  controlsDisabled?: boolean;
}>();

const emit = defineEmits<{
  (event: "toggleSidebar"): void;
  (event: "toggleTheme", ev: MouseEvent): void;
  (event: "toggleLanguage", ev: MouseEvent): void;
  (event: "logout", ev: MouseEvent): void;
  (event: "close"): void;
}>();

const { t } = useI18n();
</script>
