import { computed, ref } from "vue";
import { defineStore } from "pinia";

export type Theme = "dark" | "light";

const STORAGE_KEY = "pos_theme";

function storedTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "dark" || value === "light" ? value : null;
}

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function initialTheme(): Theme {
  return storedTheme() ?? systemTheme();
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-bs-theme", theme);
  document.documentElement.style.colorScheme = theme;
}

export const useThemeStore = defineStore("theme", () => {
  const theme = ref<Theme>(initialTheme());
  applyTheme(theme.value);

  const isDark = computed(() => theme.value === "dark");
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  function followSystem(event: MediaQueryListEvent) {
    if (storedTheme()) return;
    const next: Theme = event.matches ? "dark" : "light";
    theme.value = next;
    applyTheme(next);
  }

  media.addEventListener("change", followSystem);

  function apply(next: Theme) {
    theme.value = next;
    applyTheme(next);
  }

  function toggle() {
    set(isDark.value ? "light" : "dark");
  }

  function set(next: Theme) {
    apply(next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  return { theme, isDark, toggle, set, apply };
});
