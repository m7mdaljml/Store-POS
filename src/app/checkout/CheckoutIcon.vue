<template>
  <svg class="co-i" viewBox="0 0 24 24" aria-hidden="true" v-html="path" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ICON_PATHS, type IconName } from "./iconPaths";

const props = defineProps<{ name: IconName }>();

const path = computed(() => ICON_PATHS[props.name]);
</script>
