import { BASE_URL, stripBase } from '@/utils/basePath';

const checkInterval = 5 * 60_000;
const resumeCooldown = 30_000;

// A service worker can activate while another tab is editing. Keep that tab
// intact until it returns to a read-only screen. No form values are persisted.
function safeToReload() {
  const path = stripBase(location.pathname).replace(/\/+$/, '').toLowerCase();
  if (/^\/(dashboard\/|teacher\/|profile$|register$|student-register$|force-change-password$|login\/|auth\/|redirect$)/.test(path)) return false;
  if (location.hash.includes('token=') || new URLSearchParams(location.search).has('code')) return false;
  if (document.querySelector('[role="alertdialog"],[aria-busy="true"],[contenteditable="true"]')) return false;
  // The public header keeps a closed mobile drawer mounted as a dialog.
  // Only portal dialogs can contain sensitive actions such as a release upload.
  if (/^\/(dashboard|student)(\/|$)/.test(path) && document.querySelector('[role="dialog"]')) return false;
  return !Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'textarea,input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="range"])'
  )).some(field => field.value !== '');
}

export function startPwaUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const workers = navigator.serviceWorker;
  const scope = new URL(BASE_URL, location.origin);
  const workerUrl = new URL('sw.js', scope).href;
  const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
  let registration: ServiceWorkerRegistration | undefined;
  let checking = false;
  let lastCheck = -Infinity;
  const reloadKey = 'pbac:pwa-reload:' + scope.pathname;
  let pending: string | undefined;
  let reloading = false;
  let retry: number | undefined;

  function applyWhenSafe() {
    window.clearTimeout(retry);
    if (!pending || reloading || document.hidden || !navigator.onLine) return;
    if (!safeToReload()) {
      retry = window.setTimeout(applyWhenSafe, 2000);
      return;
    }
    // Avoid bouncing between an old cached document and a newer worker.
    try {
      if (sessionStorage.getItem(reloadKey) === pending) return;
      sessionStorage.setItem(reloadKey, pending);
    } catch { /* Storage may be disabled. */ }
    reloading = true;
    location.reload();
  }

  // Workbox serves the active precached index here, including when the tab
  // missed controllerchange during startup or restoration from the back cache.
  async function compareEntry() {
    const controller = workers.controller;
    if (!entry || controller?.scriptURL !== workerUrl || reloading) return;
    try {
      const response = await fetch(new URL('index.html', scope), { cache: 'no-store' });
      if (!response.ok) return;
      const html = await response.text();
      const src = html.match(/<script\b(?=[^>]*\btype=["']module["'])[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
      if (!src || controller !== workers.controller) return;
      const next = new URL(src, scope).href;
      if (!next.startsWith(scope.href)) return;
      pending = next !== entry ? next : undefined;
      if (!pending) {
        try { sessionStorage.removeItem(reloadKey); } catch { /* Storage disabled. */ }
      }
      applyWhenSafe();
    } catch {
      // A failed check must never disrupt offline use.
    }
  }

  async function check(force = false) {
    if (document.hidden || !navigator.onLine) return;
    applyWhenSafe();
    if (checking || reloading || (!force && Date.now() - lastCheck < resumeCooldown)) return;
    lastCheck = Date.now();
    checking = true;
    try {
      if (!registration) {
        registration = await workers.register(workerUrl, { scope: scope.href, updateViaCache: 'none' });
      } else {
        await registration.update();
      }
      await compareEntry();
    } catch {
      // Retry on the next resume, reconnect or scheduled check.
    } finally {
      checking = false;
    }
  }

  workers.addEventListener('controllerchange', compareEntry);
  document.addEventListener('visibilitychange', () => void check());
  window.addEventListener('focus', () => void check());
  window.addEventListener('pageshow', event => { if (event.persisted) void check(true); });
  window.addEventListener('online', () => void check(true));
  window.setInterval(() => void check(), checkInterval);
  void check();
}
