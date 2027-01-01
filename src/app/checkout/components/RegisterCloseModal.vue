<template>
  <div
    class="co-modal"
    role="dialog"
    aria-modal="true"
    :aria-label="t('checkout.closeRegisterTitle')"
  >
    <div class="co-modal-card">
      <h2>{{ t("checkout.closeRegisterTitle") }}</h2>
      <p>
        {{
          t("checkout.closeRegisterBody", {
            opening: fmtAmount(expected),
          })
        }}
      </p>
      <label for="co-close-cash">{{ t("checkout.countedCash") }}</label>
      <input
        id="co-close-cash"
        ref="inputEl"
        v-model="amount"
        type="text"
        inputmode="decimal"
        :placeholder="fmtAmount(expected)"
        @keydown.enter.prevent="confirm"
        @keydown.esc.prevent="$emit('cancel')"
      />
      <div class="co-row">
        <span>{{ t("checkout.variance") }}</span>
        <b>{{ fmtAmount(parsed - expected) }}</b>
      </div>
      <div class="co-modal-actions">
        <button type="button" @click="$emit('cancel')">
          {{ t("common.cancel") }}
        </button>
        <button class="primary" type="button" :disabled="busy" @click="confirm">
          {{ t("checkout.done") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { fmtAmount } from "../checkoutMath";

const props = defineProps<{ expected: number; busy: boolean }>();
const emit = defineEmits<{
  confirm: [amount: number];
  cancel: [];
}>();

const { t } = useI18n();
const amount = ref("0");
const inputEl = ref<HTMLInputElement | null>(null);
const parsed = computed(() => parseFloat(amount.value || "0") || 0);

function confirm(): void {
  const value = Number(amount.value);
  if (isNaN(value) || value < 0) return;
  emit("confirm", value);
}

onMounted(() => {
  amount.value = fmtAmount(props.expected);
  inputEl.value?.focus();
  inputEl.value?.select();
});
</script>
