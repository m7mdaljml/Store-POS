<template>
  <div
    class="auth-field"
    :class="{ invalid: !!error || invalid, 'has-trailing': !!slots.trailing }"
  >
    <label :for="id">{{ label }}</label>
    <div class="auth-input-wrap">
      <i class="bi auth-leading" :class="icon" aria-hidden="true"></i>
      <input
        :id="id"
        ref="input"
        v-model="value"
        class="auth-input"
        :type="type"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :autofocus="autofocus"
        :aria-invalid="!!error || invalid"
        :aria-describedby="error ? `${id}-error` : undefined"
      />
      <slot name="trailing" />
    </div>
    <div v-if="error" :id="`${id}-error`" class="auth-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from "vue";

const props = withDefaults(
  defineProps<{
    id: string;
    label: string;
    icon: string;
    modelValue: string;
    type?: "text" | "password";
    placeholder?: string;
    autocomplete?: string;
    autofocus?: boolean;
    invalid?: boolean;
    error?: string;
  }>(),
  {
    type: "text",
    placeholder: "",
    autocomplete: "off",
    autofocus: false,
    invalid: false,
    error: "",
  },
);

const emit = defineEmits<{
  (event: "update:modelValue", value: string): void;
}>();

const slots = useSlots();
const input = ref<HTMLInputElement | null>(null);

const value = computed({
  get: () => props.modelValue,
  set: (next: string) => emit("update:modelValue", next),
});

function focus(): void {
  input.value?.focus();
}

defineExpose({ focus });
</script>
