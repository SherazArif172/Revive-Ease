// Global submit loader.
// When a button click (or form submit) triggers a write request (POST/PUT/PATCH/DELETE)
// to our API, that button shows a spinner and is locked until the response arrives.
// Opt out on a button with: data-no-loader
import { base_url } from "../global/global";

const CLICK_WINDOW_MS = 1500; // request must start within this time after the click
const MAX_LOADING_MS = 60000; // safety: never spin forever

let last = null; // { btn, time }
const pending = new WeakMap(); // btn -> active request count

const pickButton = (el) =>
  el?.closest?.('button, input[type="submit"], input[type="button"]') || null;

const remember = (btn) => {
  if (!btn || btn.hasAttribute("data-no-loader")) return;
  last = { btn, time: Date.now() };
};

const start = (btn) => {
  const count = (pending.get(btn) || 0) + 1;
  pending.set(btn, count);
  if (count > 1) return;
  const cs = getComputedStyle(btn);
  btn.style.setProperty("--btn-loader-color", cs.color);
  if (cs.position === "static") btn.classList.add("btn-loading--rel");
  btn.classList.add("btn-loading");
  btn.setAttribute("aria-busy", "true");
  btn._loaderTimer = setTimeout(() => stop(btn, true), MAX_LOADING_MS);
};

const stop = (btn, force = false) => {
  const count = force ? 0 : (pending.get(btn) || 1) - 1;
  pending.set(btn, count);
  if (count > 0) return;
  clearTimeout(btn._loaderTimer);
  btn.classList.remove("btn-loading", "btn-loading--rel");
  btn.removeAttribute("aria-busy");
};

const isApiWrite = (input, init) => {
  const url = typeof input === "string" ? input : input?.url || "";
  const method = (init?.method || input?.method || "GET").toUpperCase();
  return method !== "GET" && method !== "HEAD" && url.startsWith(base_url);
};

export function installSubmitLoader() {
  if (window.__submitLoaderInstalled) return;
  window.__submitLoaderInstalled = true;

  // Track the button the user acted on; block repeat clicks while it is loading.
  document.addEventListener(
    "click",
    (e) => {
      const btn = pickButton(e.target);
      if (btn?.classList.contains("btn-loading")) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      remember(btn);
    },
    true
  );

  // Enter-key form submits.
  document.addEventListener(
    "submit",
    (e) => {
      const btn = e.submitter || e.target.querySelector?.('[type="submit"]');
      if (btn?.classList.contains("btn-loading")) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      remember(btn);
    },
    true
  );

  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    let btn = null;
    if (
      last &&
      Date.now() - last.time < CLICK_WINDOW_MS &&
      last.btn.isConnected &&
      isApiWrite(input, init)
    ) {
      btn = last.btn;
      start(btn);
    }
    const p = origFetch(input, init);
    if (btn) p.finally(() => stop(btn)).catch(() => {});
    return p;
  };
}
