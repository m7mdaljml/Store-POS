import { ref, watch } from "vue";

const PREFIX = "pos_checkout_";

function readBool(key: string, fallback: boolean): boolean {
  const raw = localStorage.getItem(PREFIX + key);
  return raw === null ? fallback : raw === "1";
}

function persist(key: string, value: boolean): void {
  localStorage.setItem(PREFIX + key, value ? "1" : "0");
}

/** Persisted UI preferences for the checkout workspace. */
export function useCheckoutPreferences() {
  const categoriesOpen = ref(readBool("categories_open", true));
  const printReceipt = ref(readBool("print_receipt", true));

  watch(categoriesOpen, (v) => persist("categories_open", v));
  watch(printReceipt, (v) => persist("print_receipt", v));

  return { categoriesOpen, printReceipt };
}
