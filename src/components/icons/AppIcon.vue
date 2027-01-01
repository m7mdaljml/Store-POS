<template>
  <svg class="app-icon" viewBox="0 0 24 24" aria-hidden="true" v-html="path" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { APP_ICON_PATHS, type AppIconName } from "./appIcons";

const props = defineProps<{ name: AppIconName }>();

const path = computed(() => APP_ICON_PATHS[props.name]);
</script>
