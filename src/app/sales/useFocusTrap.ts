import { nextTick, onBeforeUnmount, watch, type Ref } from "vue";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Traps Tab focus inside `panel` while `active` is true, restoring the
 * previously focused element when it becomes false. */
export function useFocusTrap(
  active: () => boolean,
  panel: Ref<HTMLElement | null>,
  initialFocus?: Ref<HTMLElement | null>,
) {
  let previous: HTMLElement | null = null;

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== "Tab" || !active()) return;
    const el = panel.value;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (n) => getComputedStyle(n).visibility !== "hidden",
    );
    if (!nodes.length) {
      e.preventDefault();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const current = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (current === first || !el.contains(current))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (current === last || !el.contains(current))) {
      e.preventDefault();
      first.focus();
    }
  }

  watch(active, async (v, prev) => {
    if (v && !prev) {
      previous = document.activeElement as HTMLElement | null;
      window.addEventListener("keydown", onKeydown, true);
      await nextTick();
      (initialFocus?.value ?? panel.value?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.value)?.focus();
    } else if (!v && prev) {
      window.removeEventListener("keydown", onKeydown, true);
      if (previous?.isConnected) previous.focus();
      previous = null;
    }
  }, { immediate: true });

  onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown, true));
}
