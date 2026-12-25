'use client';

import { useEffect, useRef, useState } from 'react';

const POLL_INTERVAL_MS = 60_000;
const VISIBILITY_COOLDOWN_MS = 30_000;

type UnreadCountPayload = {
  readonly success?: boolean;
  readonly data?: { readonly totalCount?: number };
};

/** Consulta a contagem de notificações a cada 60s e ao retornar foco (com cooldown). */
export function useNotificationCount(initialCount: number): number {
  const [totalCount, setTotalCount] = useState(initialCount);
  const stoppedRef = useRef(false);
  const lastFetchedAtRef = useRef(Date.now());

  useEffect(() => {
    setTotalCount(initialCount);
    lastFetchedAtRef.current = Date.now();
  }, [initialCount]);

  useEffect(() => {
    let active = true;

    async function loadCount(): Promise<void> {
      if (stoppedRef.current || document.hidden) return;
      lastFetchedAtRef.current = Date.now();
      try {
        const response = await fetch('/api/notifications/unread-count', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (response.status === 401 || response.status === 403) {
          stoppedRef.current = true;
          return;
        }
        if (!response.ok) return;
        const payload = (await response.json()) as UnreadCountPayload;
        const nextCount = payload.data?.totalCount;
        if (active && payload.success && typeof nextCount === 'number') {
          setTotalCount(nextCount);
        }
      } catch {
        // Falha transitória de rede mantém o último contador exibido.
      }
    }

    const timer = window.setInterval(loadCount, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (!document.hidden && Date.now() - lastFetchedAtRef.current >= VISIBILITY_COOLDOWN_MS) {
        void loadCount();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return totalCount;
}
