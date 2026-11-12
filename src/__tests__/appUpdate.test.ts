import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isBusyPage, whenToUpdate } from '../lib/appUpdate';

describe('when a page takes a new version', () => {
  it('never reloads a service going out, the projector or an article being written', () => {
    for (const path of ['/go-live', '/control', '/display', '/join-studio/ABC123', '/articles/write']) expect(isBusyPage(path)).toBe(true);
    for (const path of ['/', '/hymns/234', '/live', '/articles', '/articles/12', '/display-settings', '/controls']) expect(isBusyPage(path)).toBe(false);
    expect(whenToUpdate({ busy: true, typing: false, hidden: true, openFor: 0 })).toBe('ask');
  });
  it('takes it straight after opening, or in the background', () => {
    expect(whenToUpdate({ busy: false, typing: false, hidden: false, openFor: 5_000 })).toBe('now');
    expect(whenToUpdate({ busy: false, typing: false, hidden: true, openFor: 3_600_000 })).toBe('now');
  });
  it('asks first when the person is reading or typing', () => {
    expect(whenToUpdate({ busy: false, typing: false, hidden: false, openFor: 3_600_000 })).toBe('ask');
    expect(whenToUpdate({ busy: false, typing: true, hidden: true, openFor: 1_000 })).toBe('ask');
  });
});

/** public/sw-update.js run against a stand-in for the service worker's world */
function worker(opts: { active: boolean; clients: { id: string; url: string; answers?: boolean }[] }) {
  const handlers: Record<string, (e: unknown) => void> = {};
  const navigated: string[] = [];
  let skipped = 0;
  let pending: Promise<unknown> = Promise.resolve();
  const event = (extra: object = {}) => ({ waitUntil: (p: Promise<unknown>) => { pending = p; }, ...extra });
  const clients = opts.clients.map(c => ({
    id: c.id, url: c.url,
    postMessage: () => { if (c.answers) handlers.message(event({ data: { type: 'cw-ack' }, source: { id: c.id } })); },
    navigate: (url: string) => { navigated.push(url); return Promise.resolve(); },
  }));
  const self = {
    registration: { active: opts.active ? {} : null },
    skipWaiting: () => { skipped += 1; return Promise.resolve(); },
    clients: { matchAll: () => Promise.resolve(clients), claim: () => Promise.resolve() },
    addEventListener: (type: string, fn: (e: unknown) => void) => { handlers[type] = fn; },
  };
  new Function('self', readFileSync(resolve(__dirname, '../../public/sw-update.js'), 'utf-8'))(self);
  const run = async (type: string, extra?: object) => { handlers[type](event(extra)); await vi.runAllTimersAsync(); await pending; };
  return { run, navigated, skipped: () => skipped };
}
const HOME = 'https://celestialworship.online/hymns/5';

describe('when the new version takes over (sw-update.js)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('starts at once on the very first visit, and reloads nothing', async () => {
    const w = worker({ active: false, clients: [{ id: 'a', url: HOME }] });
    await w.run('install');
    await w.run('activate');
    expect(w.skipped()).toBe(1);
    expect(w.navigated).toEqual([]);
  });

  it('brings pages from before this existed to the new version, once', async () => {
    const w = worker({ active: true, clients: [{ id: 'a', url: HOME }, { id: 'b', url: 'https://celestialworship.online/' }] });
    await w.run('install');
    expect(w.skipped()).toBe(1);
    await w.run('activate');
    expect(w.navigated).toEqual([HOME, 'https://celestialworship.online/']);
    await w.run('activate');
    expect(w.navigated).toHaveLength(2);
  });

  it('leaves an older studio, operator desk or projector alone', async () => {
    for (const path of ['go-live', 'control', 'display', 'join-studio/ABC']) {
      const w = worker({ active: true, clients: [{ id: 'a', url: HOME }, { id: 'b', url: `https://celestialworship.online/${path}` }] });
      await w.run('install');
      await w.run('activate');
      expect(w.skipped()).toBe(0);
      expect(w.navigated).toEqual([]);
    }
  });

  it('waits for a page that knows how to update itself', async () => {
    const w = worker({ active: true, clients: [{ id: 'a', url: HOME, answers: true }] });
    await w.run('install');
    expect(w.skipped()).toBe(0);
    await w.run('message', { data: { type: 'cw-activate' }, source: { id: 'a' } });
    expect(w.skipped()).toBe(1);
    await w.run('activate');
    expect(w.navigated).toEqual([]);
  });

  it('holds back while another window is in a service, unless the person pressed Update', async () => {
    const w = worker({ active: true, clients: [{ id: 'a', url: HOME, answers: true }, { id: 'b', url: 'https://celestialworship.online/go-live', answers: true }] });
    await w.run('message', { data: { type: 'cw-activate', force: false }, source: { id: 'a' } });
    expect(w.skipped()).toBe(0);
    await w.run('message', { data: { type: 'cw-activate', force: true }, source: { id: 'a' } });
    expect(w.skipped()).toBe(1);
  });

  it('lets the studio itself update when its own button is pressed', async () => {
    const w = worker({ active: true, clients: [{ id: 'b', url: 'https://celestialworship.online/go-live', answers: true }] });
    await w.run('message', { data: { type: 'cw-activate', force: false }, source: { id: 'b' } });
    expect(w.skipped()).toBe(1);
  });

  it('ignores messages it does not know', async () => {
    const w = worker({ active: true, clients: [] });
    await w.run('message', { data: null });
    await w.run('message', { data: { type: 'SOMETHING' } });
    expect(w.skipped()).toBe(0);
  });
});
