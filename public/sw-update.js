/* Loaded into the service worker (workbox importScripts). Decides when a new version of the app takes over.

   A new version never takes over by itself while pages are open: a page asks for it ("cw-activate") at a moment
   that suits the person, and reloads. That keeps a live broadcast or a projector from losing the files it runs on.

   Pages saved before this existed cannot ask. They are recognised because they do not answer, and are brought to
   the new version once, here, unless one of them is a studio, operator or projector screen. */
var CW_BUSY = /^\/(go-live|control|display|join-studio|articles\/write)(\/|$)/;
var cwAnswered = new Set();
var cwToReload = [];

function cwPath(url) { try { return new URL(url).pathname; } catch (e) { return '/'; } }
function cwWindows() { return self.clients.matchAll({ type: 'window', includeUncontrolled: true }); }
function cwIsBusy(client) { return CW_BUSY.test(cwPath(client.url)); }

self.addEventListener('install', function (event) {
  // The very first time, nothing older is running: start at once so the app works offline from the first visit
  if (!self.registration.active) { self.skipWaiting(); return; }
  event.waitUntil(cwWindows().then(function (windows) {
    cwAnswered.clear();
    windows.forEach(function (client) { client.postMessage({ type: 'cw-update-waiting' }); });
    return new Promise(function (done) { setTimeout(done, 1500); }).then(function () {
      if (windows.some(function (client) { return cwAnswered.has(client.id); })) return;
      if (windows.some(cwIsBusy)) return;
      cwToReload = windows.map(function (client) { return client.id; });
      return self.skipWaiting();
    });
  }));
});

self.addEventListener('activate', function (event) {
  if (!cwToReload.length) return;
  var ids = cwToReload;
  cwToReload = [];
  event.waitUntil(self.clients.claim().then(cwWindows).then(function (windows) {
    // Started, not waited for: the page it loads is served by this worker, which cannot serve until this event ends
    windows
      .filter(function (client) { return ids.indexOf(client.id) >= 0; })
      .forEach(function (client) { client.navigate(client.url).catch(function () {}); });
  }).catch(function () {}));
});

self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'cw-ack' && event.source) { cwAnswered.add(event.source.id); return; }
  if (data.type !== 'cw-activate') return;
  event.waitUntil(cwWindows().then(function (windows) {
    // Another window in the middle of a service is left alone, unless the person pressed Update themselves
    var busyElsewhere = windows.some(function (client) { return (!event.source || client.id !== event.source.id) && cwIsBusy(client); });
    if (busyElsewhere && !data.force) return;
    return self.skipWaiting();
  }));
});
