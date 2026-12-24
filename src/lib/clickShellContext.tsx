import { createContext, useContext, useMemo, type MouseEvent, type ReactNode } from 'react';
import { UNSAFE_NavigationContext as NavigationContext, parsePath, type To } from 'react-router-dom';
import { toast } from 'sonner';
import i18n from 'i18next';
import { clickShellTarget, isClickPath } from './clickShell';

const ClickShellContext = createContext(false);
/** True for anything rendered inside the Click shell, so shared pages drop the website chrome there. */
export const useInClickShell = () => useContext(ClickShellContext);

let mounted = false;
const listeners = new Set<() => void>();
export const getClickShellMounted = () => mounted;
export const subscribeClickShellMounted = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const setClickShellMounted = (value: boolean) => { if (mounted !== value) { mounted = value; listeners.forEach(listener => listener()); } };

const blocked = () => {
  const lang = i18n.language;
  toast.info(lang === 'ru' ? 'Этот раздел недоступен в Click MiniApp.' : lang === 'en' ? 'This section is not available in the Click MiniApp.' : 'Bu bo‘lim Click MiniApp ichida mavjud emas.');
};
function remap(to: To): To | null {
  const path = typeof to === 'string' ? parsePath(to) : to;
  if (!path.pathname?.startsWith('/')) return to;
  const target = clickShellTarget(path.pathname);
  return target ? { ...path, pathname: target } : null;
}

/** Every Link, navigate() and plain anchor below this stays inside /click: website paths open
 * their shell screen and anything else (other pages, external sites, new tabs) is refused. */
export function ClickContainment({ children }: { children: ReactNode }) {
  const context = useContext(NavigationContext);
  const value = useMemo(() => {
    const base = context.navigator;
    const navigator = Object.assign(Object.create(base), {
      push(to: To, state?: unknown, options?: unknown) { const next = remap(to); if (next) base.push(next, state, options as never); else blocked(); },
      replace(to: To, state?: unknown, options?: unknown) { const next = remap(to); if (next) base.replace(next, state, options as never); else blocked(); },
      // Links the shell cannot open carry a marker and are hidden by `[data-click-shell]` in index.css.
      createHref(to: To) { return base.createHref(remap(to) ?? { pathname: '/click', hash: '#click-unavailable' }); },
    });
    return { ...context, navigator };
  }, [context]);
  const onClickCapture = (event: MouseEvent) => {
    const anchor = (event.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.protocol === 'tel:' || url.protocol === 'blob:') return;
    const sameOrigin = url.origin === window.location.origin;
    if (sameOrigin && isClickPath(url.pathname) && anchor.target !== '_blank' && url.hash !== '#click-unavailable') return;
    event.preventDefault();
    event.stopPropagation();
    const target = sameOrigin ? clickShellTarget(url.pathname) : null;
    if (target) context.navigator.push({ pathname: target, search: url.search, hash: url.hash }); else blocked();
  };
  return <ClickShellContext.Provider value><NavigationContext.Provider value={value}><div data-click-shell onClickCapture={onClickCapture}>{children}</div></NavigationContext.Provider></ClickShellContext.Provider>;
}
