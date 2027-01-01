export interface CheckoutKeyboardHandlers {
  focusSearch: () => void;
  newTicket: () => void;
  charge: () => void;
  completePayment: () => void;
  newSale: () => void;
  backFromPayment: () => void;
  clearSearch: () => void;
  closePopovers: () => boolean;
  onPaymentKey: (key: string) => boolean;
  isPaymentView: () => boolean;
  isSuccessView: () => boolean;
  isBusy: () => boolean;
}

/**
 * POS keyboard shortcuts from the checkout spec:
 * F2 focus search, F10 hold/new ticket, F11 charge, Enter complete payment /
 * start next sale, Escape close popovers / clear search / leave payment,
 * plus direct numeric entry on the payment view.
 */
export function useCheckoutKeyboard(h: CheckoutKeyboardHandlers) {
  function onKeyDown(e: KeyboardEvent): void {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement | null;
    const inField =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      Boolean(target?.isContentEditable);

    if (e.key === "F2") {
      e.preventDefault();
      h.focusSearch();
      return;
    }
    if (e.key === "F10") {
      e.preventDefault();
      if (!h.isBusy()) h.newTicket();
      return;
    }
    if (e.key === "F11") {
      e.preventDefault();
      if (h.isSuccessView()) return;
      if (h.isPaymentView()) h.completePayment();
      else h.charge();
      return;
    }
    if (e.key === "Escape") {
      if (h.closePopovers()) {
        e.preventDefault();
      } else if (h.isPaymentView()) {
        e.preventDefault();
        h.backFromPayment();
      } else if (h.isSuccessView()) {
        e.preventDefault();
        h.newSale();
      } else {
        h.clearSearch();
      }
      return;
    }
    if (e.key === "Enter") {
      if (h.isSuccessView()) {
        e.preventDefault();
        h.newSale();
      } else if (h.isPaymentView() && !inField && !(target instanceof HTMLButtonElement)) {
        e.preventDefault();
        h.completePayment();
      }
      return;
    }
    if (h.isPaymentView() && !inField && target?.tagName !== "BUTTON") {
      if (/^[0-9.]$/.test(e.key) || e.key === "Backspace") {
        if (h.onPaymentKey(e.key)) e.preventDefault();
      }
    }
  }

  return { onKeyDown };
}
