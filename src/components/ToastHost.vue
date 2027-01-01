<template>
  <div class="toast-host" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="item in toast.items"
        :key="item.id"
        class="toast-item"
        :class="'toast-' + item.type"
        role="status"
        @click="!item.undo && toast.dismiss(item.id)"
      >
        <i v-if="!item.undo" class="bi mx-2" :class="icons[item.type]"></i>
        <span>{{ item.message }}</span>
        <button
          v-if="item.undo"
          class="toast-undo"
          type="button"
          @click.stop="
            () => {
              toast.dismiss(item.id);
              item.undo?.();
            }
          "
        >
          {{ t("common.undo") }}
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useToast } from "../composables/useToast";

const toast = useToast();
const { t } = useI18n();
const icons: Record<string, string> = {
  success: "bi-check-circle-fill",
  error: "bi-exclamation-triangle-fill",
  info: "bi-info-circle-fill",
};
</script>
