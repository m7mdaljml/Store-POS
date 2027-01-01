<template>
  <div class="co-modal" role="dialog" aria-modal="true" :aria-label="t('checkout.openRegisterTitle')">
    <div class="co-modal-card">
      <h2>{{ t("checkout.openRegisterTitle") }}</h2>
      <p>{{ t("checkout.openRegisterBody") }}</p>
      <label for="co-open-cash">{{ t("checkout.openingCash") }}</label>
      <input
        id="co-open-cash"
        ref="inputEl"
        v-model="amount"
        type="text"
        inputmode="decimal"
        :placeholder="fmtAmount(0)"
        @keydown.enter.prevent="confirm"
        @keydown.esc.prevent="$emit('cancel')"
      />
      <div class="co-modal-actions">
        <button type="button" @click="$emit('cancel')">{{ t("common.cancel") }}</button>
        <button class="primary" type="button" :disabled="busy" @click="confirm">
          {{ t("checkout.openRegister") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { fmtAmount } from "../checkoutMath";

const props = defineProps<{ busy: boolean }>();
const emit = defineEmits<{
  confirm: [amount: number];
  cancel: [];
}>();

const { t } = useI18n();
const amount = ref("0");
const inputEl = ref<HTMLInputElement | null>(null);

function confirm(): void {
  const parsed = Number(amount.value);
  if (isNaN(parsed) || parsed < 0) return;
  emit("confirm", parsed);
}

onMounted(() => {
  inputEl.value?.focus();
  inputEl.value?.select();
});
</script>
