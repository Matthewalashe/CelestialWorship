import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { applyUpdate, offerMoment, subscribeUpdate, updateWaiting } from '../lib/appUpdate';
import { tr } from '../i18n';

/** Says a new version of the app is ready, and takes it when the person moves to another screen */
export function UpdateNotice() {
  const waiting = useSyncExternalStore(subscribeUpdate, updateWaiting);
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    offerMoment(true);
  }, [pathname]);

  // Nothing is ever drawn over the projector or a phone that is filming
  if (!waiting || /^\/(display|join-studio)(\/|$)/.test(pathname)) return null;
  return (
    <div role="status" className="fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 z-[75] flex items-center gap-3 rounded-2xl border pl-4 pr-2 py-2 shadow-lg max-w-[92vw]"
         style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
      <span className="text-sm font-semibold">{tr('A new version is ready')}</span>
      <button onClick={() => applyUpdate(true)} className="btn-primary px-3 py-1.5 rounded-xl text-sm font-semibold">{tr('Update')}</button>
    </div>
  );
}
