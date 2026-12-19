import { computed, reactive } from "vue";

export const LOADER_MIN_MS_START = 900;
export const LOADER_MIN_MS_SWITCH = 1500;
const ENTER_FADE_MS = 150;
const EXIT_MS = 450;

export type LoaderMode = "start" | "switch";

type ShowOptions = {
  minMs?: number;
  mode?: LoaderMode;
};

type SwitchOptions = {
  minMs?: number;
  apply: () => void | Promise<void>;
  isReady?: () => boolean | Promise<boolean>;
  trigger?: HTMLElement | null;
  restoreFocus?: boolean;
};

const state = reactive({
  visible: false,
  leaving: false,
  mode: "start" as LoaderMode,
  switching: false,
});

let shownAt = 0;
let hidePromise: Promise<void> | null = null;
let inertEls: Array<{
  el: HTMLElement;
  ariaHidden: string | null;
  inert: boolean;
}> = [];

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

function setAppInert(inert: boolean) {
  const root = document.getElementById("app-shell-root");
  if (!root) return;
  if (inert) {
    inertEls = [];
    Array.from(root.children).forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.classList.contains("app-loader")) return;
      inertEls.push({
        el: node,
        ariaHidden: node.getAttribute("aria-hidden"),
        inert: (node as any).inert === true,
      });
      node.setAttribute("aria-hidden", "true");
      try {
        (node as any).inert = true;
      } catch {
        /* older runtimes */
      }
    });
  } else {
    for (const entry of inertEls) {
      if (entry.ariaHidden == null) entry.el.removeAttribute("aria-hidden");
      else entry.el.setAttribute("aria-hidden", entry.ariaHidden);
      try {
        (entry.el as any).inert = entry.inert;
      } catch {
        /* ignore */
      }
    }
    inertEls = [];
  }
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useAppLoader() {
  async function show(opts: ShowOptions = {}) {
    const mode = opts.mode ?? "start";
    state.mode = mode;
    if (state.visible && !state.leaving) return;
    // if leaving, wait for it to finish then show fresh
    if (hidePromise) await hidePromise;
    state.leaving = false;
    state.visible = true;
    shownAt = performance.now();
    // allow DOM paint then set inert
    await nextFrame();
    setAppInert(true);
  }

  async function hide(opts: { minMs?: number } = {}) {
    if (!state.visible || state.leaving)
      return hidePromise ?? Promise.resolve();
    const minMs =
      opts.minMs ??
      (state.mode === "switch" ? LOADER_MIN_MS_SWITCH : LOADER_MIN_MS_START);
    const elapsed = performance.now() - shownAt;
    const remaining = Math.max(0, minMs - elapsed);
    if (remaining > 0) await wait(remaining);
    state.leaving = true;
    const exitMs = reducedMotion() ? 0 : EXIT_MS;
    hidePromise = (async () => {
      if (exitMs > 0) await wait(exitMs);
      setAppInert(false);
      state.visible = false;
      state.leaving = false;
      hidePromise = null;
    })();
    return hidePromise;
  }

  async function runSwitch(opts: SwitchOptions) {
    if (state.switching || state.visible) return;
    state.switching = true;
    const trigger =
      opts.trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    const minMs = opts.minMs ?? LOADER_MIN_MS_SWITCH;
    try {
      await show({ mode: "switch", minMs });
      // fade-in window (opacity entrance) before applying change underneath
      await wait(reducedMotion() ? 0 : ENTER_FADE_MS);
      await opts.apply();
      // wait for UI to re-render
      await nextFrame();
      await nextFrame();
      if (opts.isReady) {
        const deadline = performance.now() + 2000;
        while (performance.now() < deadline) {
          if (await opts.isReady()) break;
          await wait(30);
        }
      }
      await hide({ minMs });
    } catch (err) {
      console.error("[loader] switch failed", err);
      if (state.visible) await hide({ minMs: 0 });
      throw err;
    } finally {
      state.switching = false;
      // restore focus to the trigger (auth triggers unmount after navigation)
      if (opts.restoreFocus !== false && trigger && typeof trigger.focus === "function") {
        requestAnimationFrame(() => {
          try {
            trigger.focus();
          } catch {
            /* ignore */
          }
        });
      }
    }
  }

  return {
    state,
    isVisible: computed(() => state.visible),
    isLeaving: computed(() => state.leaving),
    isSwitching: computed(() => state.switching || state.visible),
    show,
    hide,
    showLoader: show,
    hideLoader: hide,
    runSwitch,
    LOADER_MIN_MS_START,
    LOADER_MIN_MS_SWITCH,
  };
}
