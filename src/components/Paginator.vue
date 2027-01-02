<template>
  <nav
    v-if="totalPages > 1"
    class="pos-pager"
    :aria-label="t('common.pagination')"
  >
    <button
      class="pos-pager-btn"
      type="button"
      :disabled="page <= 1 || disabled"
      :aria-label="t('common.prevPage')"
      @click="go(page - 1)"
    >
      <i class="bi" :class="rtl ? 'bi-chevron-right' : 'bi-chevron-left'"></i>
    </button>

    <template v-for="(item, i) in items" :key="`${item}-${i}`">
      <button
        v-if="typeof item === 'number'"
        class="pos-pager-btn pos-pager-num"
        type="button"
        :class="{ active: item === page }"
        :disabled="disabled"
        :aria-current="item === page ? 'page' : undefined"
        @click="go(item)"
      >
        {{ item }}
      </button>
      <button
        v-else
        class="pos-pager-btn pos-pager-dots"
        type="button"
        :disabled="disabled"
        :title="t('common.morePages')"
        @click="goDots(item)"
      >
        …
      </button>
    </template>

    <button
      class="pos-pager-btn"
      type="button"
      :disabled="page >= totalPages || disabled"
      :aria-label="t('common.nextPage')"
      @click="go(page + 1)"
    >
      <i class="bi" :class="rtl ? 'bi-chevron-left' : 'bi-chevron-right'"></i>
    </button>
  </nav>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";

/**
 * Page-number pagination bar with a sliding window.
 *  - Known totals: pass `total-items` (+ `page-size`) and every page is reachable.
 *  - Unknown totals (backend "has more" style): pass `has-more` instead.
 */
const props = withDefaults(
  defineProps<{
    page: number;
    pageSize?: number;
    /** Total record count when known (client-side lists). */
    totalItems?: number | null;
    /** Whether a page after the current one exists (server-side lists). */
    hasMore?: boolean;
    disabled?: boolean;
  }>(),
  {
    pageSize: 20,
    totalItems: null,
    hasMore: false,
    disabled: false,
  },
);

const emit = defineEmits<{ "update:page": [page: number] }>();
const { t, locale } = useI18n();

const totalPages = computed(() => {
  if (props.totalItems != null) {
    return Math.max(1, Math.ceil(props.totalItems / props.pageSize));
  }
  return props.page + (props.hasMore ? 1 : 0);
});

type PageItem = number | "dots-left" | "dots-right";
const items = computed<PageItem[]>(() => {
  const total = totalPages.value;
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(2, props.page - 2);
  const end = Math.min(total - 1, props.page + 2);
  const list: PageItem[] = [1];
  if (start > 2) list.push("dots-left");
  for (let p = start; p <= end; p++) list.push(p);
  if (end < total - 1) list.push("dots-right");
  list.push(total);
  return list;
});

function go(target: number) {
  if (props.disabled) return;
  const clamped = Math.min(Math.max(1, target), totalPages.value);
  if (clamped !== props.page) emit("update:page", clamped);
}
/** Ellipsis jumps three pages toward the hidden range. */
function goDots(item: PageItem) {
  go(item === "dots-left" ? props.page - 3 : props.page + 3);
}
const rtl = computed(() => locale.value === "ar");
</script>

<style scoped>
.pos-pager {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.pos-pager-btn {
  min-width: 44px;
  height: 44px;
  padding: 0 10px;
  border-radius: 12px;
  border: 1px solid var(--pos-border);
  background: var(--pos-surface);
  color: var(--pos-text);
  font: 700 14px "JetBrains Mono", ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
  display: inline-grid;
  place-items: center;
  line-height: 1;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.pos-pager-btn:hover:not(:disabled):not(.active) {
  background: var(--pos-hover-bg);
}
.pos-pager-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.pos-pager-btn.active {
  background: linear-gradient(90deg, var(--pos-active-from), var(--pos-active-to));
  color: var(--pos-active-text);
  border-color: var(--pos-active-border);
  box-shadow: inset 0 0 0 1px var(--pos-active-border);
}
.pos-pager-dots {
  font-family: inherit;
  font-weight: 700;
}
</style>
