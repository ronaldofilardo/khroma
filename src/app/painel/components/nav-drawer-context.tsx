'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';

/** Sidebar fixa só em desktop com mouse. Tablets (inclusive em paisagem) usam drawer. */
const DESKTOP_NAV_QUERY = '(min-width: 1024px) and (pointer: fine)';

type NavDrawerValue = {
  readonly isOpen: boolean;
  readonly open: () => void;
  readonly close: () => void;
  readonly toggle: () => void;
};

const NavDrawerContext = createContext<NavDrawerValue | null>(null);

function subscribeDesktop(onChange: () => void): () => void {
  const mql = window.matchMedia(DESKTOP_NAV_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_NAV_QUERY).matches;
}

function getServerDesktopSnapshot(): boolean {
  return false;
}

export function useIsDesktopNav(): boolean {
  return useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, getServerDesktopSnapshot);
}

/**
 * Guarda o caminho em que o drawer foi aberto. Ao navegar para outra rota,
 * o drawer fecha sozinho, sem efeito colateral em useEffect.
 */
export function NavDrawerProvider({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const [openedPath, setOpenedPath] = useState<string | null>(null);
  const isOpen = openedPath !== null && openedPath === pathname;
  const isDesktop = useIsDesktopNav();

  useEffect(() => {
    if (!isOpen || isDesktop) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenedPath(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isDesktop]);

  const value = useMemo<NavDrawerValue>(
    () => ({
      isOpen,
      open: () => setOpenedPath(pathname),
      close: () => setOpenedPath(null),
      toggle: () => setOpenedPath(isOpen ? null : pathname),
    }),
    [isOpen, pathname],
  );

  return <NavDrawerContext.Provider value={value}>{children}</NavDrawerContext.Provider>;
}

export function useNavDrawer(): NavDrawerValue {
  const context = useContext(NavDrawerContext);
  if (context === null) {
    throw new Error('useNavDrawer precisa estar dentro de NavDrawerProvider.');
  }
  return context;
}
