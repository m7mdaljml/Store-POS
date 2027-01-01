<template>
  <aside class="sidebar" :class="{ collapsed }">
    <div class="sidebar-brand">
      <img v-if="storeLogo" :src="storeLogo" class="brand-logo" alt="" />
      <div v-else class="sidebar-brand-icon">
        <AppIcon name="store" />
      </div>
      <div v-if="!collapsed" class="sidebar-brand-meta">
        <div class="sidebar-brand-name">{{ storeName }}</div>
        <div class="sidebar-brand-sub">{{ t("app.mainBranch") }}</div>
      </div>
    </div>

    <nav class="sidebar-nav">
      <div v-for="(section, index) in sections" :key="index" class="sidebar-group">
        <div v-if="section.label" class="sidebar-group-label">{{ section.label }}</div>
        <RouterLink
          v-for="item in section.items"
          :key="item.to"
          :to="item.to"
          class="sidebar-link"
          active-class="active"
          :title="item.label"
        >
          <AppIcon class="sidebar-link-icon" :name="iconName(item.icon)" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </RouterLink>
      </div>
    </nav>

    <div v-if="user" class="sidebar-user" :title="user.fullName">
      <div class="sidebar-user-avatar">
        {{ user.fullName.charAt(0).toUpperCase() }}
      </div>
      <div v-if="!collapsed" class="sidebar-user-meta">
        <div class="sidebar-user-name">{{ user.fullName }}</div>
        <div class="sidebar-user-role">{{ roleLabel }}</div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import AppIcon from "./icons/AppIcon.vue";
import { APP_ICON_PATHS, type AppIconName } from "./icons/appIcons";
import type { AuthUser, SidebarNavSection } from "../types";

defineProps<{
  sections: SidebarNavSection[];
  storeName: string;
  storeLogo: string | null;
  user: AuthUser | null;
  roleLabel: string;
  collapsed: boolean;
}>();

const { t } = useI18n();

function iconName(icon: string): AppIconName {
  return (icon in APP_ICON_PATHS ? icon : "box") as AppIconName;
}
</script>
