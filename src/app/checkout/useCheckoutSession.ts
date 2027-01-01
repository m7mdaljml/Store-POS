import { ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import type {
  CartItem,
  CustomerLite,
  SaleReceipt,
  SaleResult,
  SaleSession,
} from "../../types";
import { buildReceiptHtml, printReceipt } from "../../lib/receipt";
import { useAuth } from "../../composables/useAuth";

export type PaymentMethod = "cash" | "card";

export interface SaleSubmission {
  items: CartItem[];
  orderDiscount: number;
  tax: number;
  total: number;
  method: PaymentMethod;
  cashReceived: number;
  customerId: number | null;
  heldSaleId: number | null;
}

/** Register session state, customers, and sale submission (API unchanged). */
export function useCheckoutSession() {
  const auth = useAuth();
  const openSession = ref<SaleSession | null>(null);
  const customers = ref<CustomerLite[]>([]);
  const registerBusy = ref(false);
  const committing = ref(false);

  async function loadOpenSession(): Promise<void> {
    openSession.value = await invoke<SaleSession | null>("get_open_session");
  }

  async function loadCustomers(): Promise<void> {
    customers.value = await invoke<CustomerLite[]>("list_customers_lite");
  }

  async function openRegister(openingCash: number): Promise<SaleSession> {
    registerBusy.value = true;
    try {
      const session = await invoke<SaleSession>("open_session", {
        input: {
          openingCash,
          userId: auth.user?.id ?? null,
        },
      });
      openSession.value = session;
      return session;
    } finally {
      registerBusy.value = false;
    }
  }

  async function closeRegister(countedCash: number): Promise<SaleSession> {
    if (!openSession.value) throw new Error("No open register session");
    registerBusy.value = true;
    try {
      const session = await invoke<SaleSession>("close_session", {
        input: {
          sessionId: openSession.value.id,
          closingCash: countedCash,
          userId: auth.user?.id ?? null,
        },
      });
      openSession.value = null;
      return session;
    } finally {
      registerBusy.value = false;
    }
  }

  /**
   * Only cash and card are exposed by the new checkout UI; both map to the
   * existing `create_sale` payment shape with no backend changes.
   */
  async function submitSale(input: SaleSubmission): Promise<SaleResult> {
    if (!openSession.value) throw new Error("No open register session");
    if (!input.items.length) throw new Error("No items in the ticket");

    const payments =
      input.method === "cash"
        ? [
            {
              method: "cash",
              amount: Number(Math.max(input.total, input.cashReceived).toFixed(3)),
              reference: null,
              customerId: null,
            },
          ]
        : [
            {
              method: "card",
              amount: Number(input.total.toFixed(3)),
              reference: null,
              customerId: null,
            },
          ];

    committing.value = true;
    try {
      return await invoke<SaleResult>("create_sale", {
        input: {
          items: input.items.map((i) => ({
            productId: i.productId,
            qty: i.qty,
            price: i.price,
            costPrice: i.costPrice,
            discount: i.discount,
          })),
          payments,
          discount: input.orderDiscount,
          tax: input.tax,
          customerId: input.customerId,
          userId: auth.user?.id ?? null,
          heldSaleId: input.heldSaleId,
          sessionId: openSession.value.id,
        },
      });
    } finally {
      committing.value = false;
    }
  }

  async function printSaleReceipt(saleId: number): Promise<void> {
    const receipt = await invoke<SaleReceipt>("get_sale_receipt", {
      input: { saleId },
    });
    await printReceipt(buildReceiptHtml(receipt));
  }

  return {
    openSession,
    customers,
    registerBusy,
    committing,
    loadOpenSession,
    loadCustomers,
    openRegister,
    closeRegister,
    submitSale,
    printSaleReceipt,
  };
}
