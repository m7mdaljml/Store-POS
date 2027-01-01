import { computed, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "vue-i18n";
import { useCartStore } from "../../stores/cart";
import { useAuth } from "../../composables/useAuth";
import { useToast } from "../../composables/useToast";
import type {
  CartItem,
  HoldSaleResult,
  ResumeSaleRecord,
  SaleRecord,
} from "../../types";
import type { Paged } from "../../composables/usePagedList";
import type { DiscountType } from "./checkoutMath";

export interface TicketTab {
  key: number;
  /** Existing held sale id in the database, null for a brand-new ticket. */
  saleId: number | null;
  saleNo: string | null;
  customerId: number | null;
  items: CartItem[];
  orderDiscountType: DiscountType;
  orderDiscountValue: number;
  /** False for held sales listed at startup until resume_sale hydrates them. */
  loaded: boolean;
  /** Count shown on the tab badge before hydration. */
  itemCount: number;
}

interface TicketSnapshot {
  items: CartItem[];
  orderDiscountType: DiscountType;
  orderDiscountValue: number;
  saleId: number | null;
  saleNo: string | null;
  customerId: number | null;
}

let nextKey = 1;

function freshTab(): TicketTab {
  return {
    key: nextKey++,
    saleId: null,
    saleNo: null,
    customerId: null,
    items: [],
    orderDiscountType: "fixed",
    orderDiscountValue: 0,
    loaded: true,
    itemCount: 0,
  };
}

function cloneItems(items: CartItem[]): CartItem[] {
  return items.map((i) => ({ ...i }));
}

/**
 * Maps ticket tabs to the existing DB held-sales commands:
 * - `+` / F10 holds the current non-empty ticket via `hold_sale` and opens a new tab
 * - startup loads held rows as tabs; selecting one calls `resume_sale`
 * - completing a held tab passes its `heldSaleId` to `create_sale`
 * - clearing/discarding a held tab calls `cancel_held_sale` with Undo
 *
 * The active tab is backed by the existing Pinia `useCartStore`, so cart math,
 * tax and order discount behavior stay unchanged.
 */
export function useCheckoutTabs() {
  const cart = useCartStore();
  const auth = useAuth();
  const toast = useToast();
  const { t } = useI18n();

  const tabs = ref<TicketTab[]>([freshTab()]);
  const activeIndex = ref(0);
  const busy = ref(false);

  const active = computed<TicketTab>(() => {
    const tab = tabs.value[activeIndex.value] ?? tabs.value[0];
    return {
      ...tab,
      items: cloneItems(cart.items),
      orderDiscountType: cart.orderDiscountType,
      orderDiscountValue: cart.orderDiscountValue,
      loaded: true,
      itemCount: cart.itemCount,
    };
  });

  const activeSaleId = computed(() => tabs.value[activeIndex.value]?.saleId ?? null);
  const activeCustomerId = computed(
    () => tabs.value[activeIndex.value]?.customerId ?? null,
  );

  function snapshotOf(index: number): TicketSnapshot {
    const tab = tabs.value[index];
    return {
      items: cloneItems(cart.items),
      orderDiscountType: cart.orderDiscountType,
      orderDiscountValue: cart.orderDiscountValue,
      saleId: tab?.saleId ?? null,
      saleNo: tab?.saleNo ?? null,
      customerId: tab?.customerId ?? null,
    };
  }

  /** Persist the live cart store into the tab being left behind. */
  function captureActive(): void {
    const tab = tabs.value[activeIndex.value];
    if (!tab) return;
    tab.items = cloneItems(cart.items);
    tab.orderDiscountType = cart.orderDiscountType;
    tab.orderDiscountValue = cart.orderDiscountValue;
    tab.itemCount = cart.itemCount;
    tab.loaded = true;
  }

  function loadSnapshotIntoTab(index: number, snapshot: Partial<TicketSnapshot>): void {
    const tab = tabs.value[index];
    if (!tab) return;
    if (snapshot.items) tab.items = cloneItems(snapshot.items);
    if (snapshot.orderDiscountType) tab.orderDiscountType = snapshot.orderDiscountType;
    if (snapshot.orderDiscountValue !== undefined) {
      tab.orderDiscountValue = snapshot.orderDiscountValue;
    }
    if (snapshot.saleId !== undefined) tab.saleId = snapshot.saleId;
    if (snapshot.saleNo !== undefined) tab.saleNo = snapshot.saleNo;
    if (snapshot.customerId !== undefined) tab.customerId = snapshot.customerId;
    tab.loaded = true;
    tab.itemCount = tab.items.reduce((sum, i) => sum + i.qty, 0);
  }

  function loadTabIntoCart(tab: TicketTab): void {
    cart.clear();
    for (const item of tab.items) cart.add({ ...item });
    cart.setOrderDiscount(tab.orderDiscountType, tab.orderDiscountValue);
  }

  async function resumeHeld(saleId: number): Promise<ResumeSaleRecord> {
    return invoke<ResumeSaleRecord>("resume_sale", {
      input: { saleId, userId: auth.user?.id ?? null },
    });
  }

  async function holdItems(
    items: CartItem[],
    discount: number,
    tax: number,
    customerId: number | null,
  ): Promise<HoldSaleResult> {
    return invoke<HoldSaleResult>("hold_sale", {
      input: {
        items: items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
          price: i.price,
          costPrice: i.costPrice,
          discount: i.discount,
        })),
        discount,
        tax,
        customerId,
        userId: auth.user?.id ?? null,
      },
    });
  }

  async function cancelHeld(saleId: number): Promise<void> {
    await invoke("cancel_held_sale", {
      input: { saleId, userId: auth.user?.id ?? null },
    });
  }

  /** Load all existing `status: 'held'` rows as tabs on startup. */
  async function loadHeldTabs(): Promise<void> {
    const rows = (
      await invoke<Paged<SaleRecord>>("list_sales", {
        input: { status: "held", limit: null },
      })
    ).items;
    for (const row of rows) {
      if (tabs.value.some((tab) => tab.saleId === row.id)) continue;
      tabs.value.push({
        key: nextKey++,
        saleId: row.id,
        saleNo: row.saleNo,
        customerId: null,
        items: [],
        orderDiscountType: "fixed",
        orderDiscountValue: 0,
        loaded: false,
        itemCount: row.itemCount,
      });
    }
  }

  async function selectTicket(index: number): Promise<void> {
    if (index === activeIndex.value || index < 0 || index >= tabs.value.length) return;
    captureActive();
    activeIndex.value = index;
    const target = tabs.value[index];
    if (!target.loaded && target.saleId !== null) {
      busy.value = true;
      try {
        const record = await resumeHeld(target.saleId);
        loadSnapshotIntoTab(index, {
          items: record.items.map((li) => ({
            productId: li.productId,
            name: li.name,
            price: li.price,
            qty: li.qty,
            discount: li.discount,
            costPrice: li.costPrice,
            taxRate: li.taxRate ?? 0,
          })),
          orderDiscountType: "fixed",
          orderDiscountValue: record.discount,
          customerId: record.customerId,
          saleNo: record.saleNo,
        });
      } catch (e: unknown) {
        toast.error(String(e));
      } finally {
        busy.value = false;
      }
    }
    loadTabIntoCart(tabs.value[index]);
  }

  /** F10 / `+`: hold the current non-empty ticket in DB, then start a new tab. */
  async function startNewTicket(): Promise<void> {
    if (busy.value) return;
    const index = activeIndex.value;
    const current = tabs.value[index];
    captureActive();
    busy.value = true;
    try {
      if (current && current.saleId === null && cart.items.length) {
        const held = await holdItems(
          cloneItems(cart.items),
          cart.orderDiscountAmount,
          cart.tax,
          current.customerId,
        );
        current.saleId = held.saleId;
        current.saleNo = held.saleNo;
        toast.success(t("checkout.ticketHeld"));
      }
      const tab = freshTab();
      tabs.value.push(tab);
      activeIndex.value = tabs.value.length - 1;
      loadTabIntoCart(tab);
      return;
    } catch (e: unknown) {
      toast.error(String(e));
      return;
    } finally {
      busy.value = false;
    }
  }

  /** Undoable clear of the active ticket. */
  function clearTicket(): void {
    const index = activeIndex.value;
    const before = snapshotOf(index);
    if (!before.items.length && !before.saleId) return;

    cart.clear();
    loadSnapshotIntoTab(index, {
      items: [],
      orderDiscountType: "fixed",
      orderDiscountValue: 0,
      saleId: null,
      saleNo: null,
      customerId: null,
    });

    const restore = async () => {
      if (activeIndex.value !== index && index < tabs.value.length) {
        captureActive();
        activeIndex.value = index;
      }
      loadSnapshotIntoTab(index, before);
      loadTabIntoCart(tabs.value[index]);
      if (before.saleId !== null) {
        try {
          const held = await holdItems(
            before.items,
            cart.orderDiscountAmount,
            cart.tax,
            before.customerId,
          );
          tabs.value[index].saleId = held.saleId;
          tabs.value[index].saleNo = held.saleNo;
        } catch (e: unknown) {
          toast.error(String(e));
        }
      }
    };

    if (before.saleId !== null) {
      void cancelHeld(before.saleId).catch((e: unknown) => toast.error(String(e)));
    }
    toast.undo(t("checkout.ticketCleared"), () => void restore());
  }

  /** Undoable discard of a ticket (used by the header "Discard ticket" action). */
  async function discardTicket(index = activeIndex.value): Promise<void> {
    if (busy.value || index < 0 || index >= tabs.value.length) return;
    const target = tabs.value[index];
    busy.value = true;
    try {
      if (index === activeIndex.value) captureActive();
      let before = snapshotOf(index);
      if (!target.loaded && target.saleId !== null) {
        const record = await resumeHeld(target.saleId);
        before = {
          items: record.items.map((li) => ({
            productId: li.productId,
            name: li.name,
            price: li.price,
            qty: li.qty,
            discount: li.discount,
            costPrice: li.costPrice,
            taxRate: li.taxRate ?? 0,
          })),
          orderDiscountType: "fixed",
          orderDiscountValue: record.discount,
          saleId: record.saleId,
          saleNo: record.saleNo,
          customerId: record.customerId,
        };
      }
      if (before.saleId !== null) await cancelHeld(before.saleId);
      tabs.value.splice(index, 1);
      if (!tabs.value.length) tabs.value.push(freshTab());
      if (activeIndex.value > index) activeIndex.value--;
      if (activeIndex.value >= tabs.value.length) {
        activeIndex.value = tabs.value.length - 1;
      }
      loadTabIntoCart(tabs.value[activeIndex.value]);

      toast.undo(t("checkout.ticketDiscarded"), () => {
        const restored = freshTab();
        restored.items = cloneItems(before.items);
        restored.orderDiscountType = before.orderDiscountType;
        restored.orderDiscountValue = before.orderDiscountValue;
        restored.customerId = before.customerId;
        tabs.value.splice(Math.min(index, tabs.value.length), 0, restored);
        activeIndex.value = Math.min(index, tabs.value.length - 1);
        loadTabIntoCart(restored);
        if (before.saleId !== null) {
          void holdItems(
            before.items,
            cart.orderDiscountAmount,
            cart.tax,
            before.customerId,
          )
            .then((held) => {
              restored.saleId = held.saleId;
              restored.saleNo = held.saleNo;
            })
            .catch((e: unknown) => toast.error(String(e)));
        }
      });
    } catch (e: unknown) {
      toast.error(String(e));
    } finally {
      busy.value = false;
    }
  }

  /** Remove a completed tab after `create_sale` succeeded. */
  function removeCompletedTicket(): void {
    tabs.value.splice(activeIndex.value, 1);
    if (!tabs.value.length) tabs.value.push(freshTab());
    if (activeIndex.value >= tabs.value.length) {
      activeIndex.value = tabs.value.length - 1;
    }
    loadTabIntoCart(tabs.value[activeIndex.value]);
  }

  return {
    tabs,
    activeIndex,
    active,
    activeSaleId,
    activeCustomerId,
    busy,
    loadHeldTabs,
    selectTicket,
    startNewTicket,
    clearTicket,
    discardTicket,
    removeCompletedTicket,
    cancelHeld,
  };
}
