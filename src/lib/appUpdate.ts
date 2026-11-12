/**
 * Keeping the app current. The saved copy of the app (the service worker's) is what opens, so without this a person
 * keeps yesterday's app until they have fully closed and reopened it twice, and one who never closes it keeps it for good.
 *
 * Here the app looks for a new version when it opens, when it comes back to the front, and every half hour. When one
 * has been downloaded it is taken at a moment that costs the person nothing: straight after opening, while the app is
 * in the background, or on moving to another screen. Otherwise a small notice offers it. A live broadcast, the
 * operator's desk and the projector are never interrupted. The other half of this is public/sw-update.js.
 */

declare const __BUILD__: string | undefined;
/** When this copy of the app was built, e.g. 2026.11.11-1432 */
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

const BUSY = /^\/(go-live|control|display|join-studio|articles\/write)(\/|$)/;
const JUST_OPENED = 60_000;
const CHECK_EVERY = 30 * 60_000;
const CHECK_GAP = 5 * 60_000;
const RELOAD_GAP = 30_000;

/** Screens that must not be reloaded under the person: a service going out, the projector, an article being written */
export const isBusyPage = (path: string) => BUSY.test(path);

/** Take the new version now, or offer it and wait */
export function whenToUpdate(s: { busy: boolean; typing: boolean; hidden: boolean; openFor: number }): 'now' | 'ask' {
  if (s.busy || s.typing) return 'ask';
  return s.hidden || s.openFor < JUST_OPENED ? 'now' : 'ask';
}

let registration: ServiceWorkerRegistration | null = null;
let waiting = false;
let asked = false;
let reloading = false;
let lastCheck = 0;
const opened = Date.now();
const subscribers = new Set<() => void>();

/** For the notice: whether a new version is ready and this page is still the old one */
export function subscribeUpdate(fn: () => void): () => void { subscribers.add(fn); return () => { subscribers.delete(fn); }; }
export function updateWaiting(): boolean { return waiting; }

function setWaiting(on: boolean) {
  if (waiting === on) return;
  waiting = on;
  subscribers.forEach(fn => fn());
}

function isTyping(): boolean {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable);
}

function suits(): 'now' | 'ask' {
  return whenToUpdate({ busy: isBusyPage(window.location.pathname), typing: isTyping(), hidden: document.visibilityState === 'hidden', openFor: Date.now() - opened });
}

function reload() {
  if (reloading) return;
  reloading = true;
  window.location.reload();
}

/**
 * Take the new version. `force` is for when the person pressed the button themselves; without it, the update holds
 * back while another window is in the middle of a service.
 */
export function applyUpdate(force: boolean) {
  const worker = registration?.waiting;
  if (!worker) { reload(); return; } // it has taken over already, from another window: only this page is old
  asked = true;
  worker.postMessage({ type: 'cw-activate', force });
}

/** A moment has come that may suit: moving to another screen, or the app going to the background */
export function offerMoment(movedScreen: boolean) {
  if (!waiting) return;
  if (movedScreen ? !isBusyPage(window.location.pathname) : suits() === 'now') applyUpdate(false);
}

function consider() {
  if (!registration?.waiting || !navigator.serviceWorker.controller) return;
  setWaiting(true);
  if (suits() === 'now') applyUpdate(false);
}

/** Looks for a new version now and waits for it to download. True when one is ready. Rejects when offline. */
export async function checkForUpdate(): Promise<boolean> {
  const reg = registration ?? await navigator.serviceWorker?.getRegistration();
  if (!reg) return false;
  lastCheck = Date.now();
  await reg.update();
  const coming = reg.installing;
  if (coming) {
    await new Promise<void>(done => {
      coming.addEventListener('statechange', () => { if (coming.state !== 'installing') done(); });
      setTimeout(done, 90_000);
    });
  }
  return !!reg.waiting;
}

function quietCheck() {
  if (!registration || !navigator.onLine || Date.now() - lastCheck < CHECK_GAP) return;
  lastCheck = Date.now();
  void registration.update().catch(() => {});
}

/** A part of the app that the saved copy no longer has: load the new app, but never in a loop */
function recoverFromMissingPart(e: Event) {
  if (isBusyPage(window.location.pathname)) return;
  try {
    const last = Number(sessionStorage.getItem('cw-reloaded-at') || 0);
    if (Date.now() - last < RELOAD_GAP) return;
    sessionStorage.setItem('cw-reloaded-at', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  reload();
}

export function startAppUpdates() {
  document.documentElement.dataset.build = BUILD;
  window.addEventListener('vite:preloadError', recoverFromMissingPart);
  const sw = navigator.serviceWorker;
  if (!sw || !import.meta.env.PROD) return;

  let hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    // The first visit: the app has just been saved, and nothing here is old
    if (!hadController) { hadController = true; return; }
    if (asked || suits() === 'now') reload();
    else setWaiting(true);
  });
  // The new version asks whether this page knows how to update itself. Older pages cannot answer.
  sw.addEventListener('message', e => {
    if (e.data?.type === 'cw-update-waiting') (e.source as ServiceWorker | null)?.postMessage({ type: 'cw-ack' });
  });

  const register = () => {
    sw.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(reg => {
      registration = reg;
      lastCheck = Date.now(); // the browser looks once by itself as the page opens
      reg.addEventListener('updatefound', () => {
        const coming = reg.installing;
        coming?.addEventListener('statechange', () => { if (coming.state === 'installed') consider(); });
      });
      consider(); // one may have been downloaded on an earlier visit
      setInterval(() => { lastCheck = 0; quietCheck(); }, CHECK_EVERY);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') quietCheck();
        else offerMoment(false);
      });
      window.addEventListener('online', quietCheck);
    }).catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
