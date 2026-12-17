import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The database client, loaded when it is first wanted rather than before the app can draw.
 * The code that runs at start-up (sign-in, the profile, the menu) reaches the database through this, so opening
 * a hymn or a chapter does not wait for about 200 KB of database code. Screens that load later may import
 * '../supabase' directly: by the time they open, it is usually here already.
 */
let pending: Promise<SupabaseClient> | null = null;

export function db(): Promise<SupabaseClient> {
  pending ??= import('../supabase').then(m => m.supabase).catch(e => { pending = null; throw e; });
  return pending;
}

/** Start fetching it without waiting, once the first screen is up */
export function warmDb() {
  const go = () => { void db().catch(() => {}); };
  const idle = (window as unknown as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (idle) idle(go, { timeout: 2500 }); else setTimeout(go, 600);
}
