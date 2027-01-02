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
  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    seqRef.current += 1;
    abortRef.current?.abort();
    setTotalCount(initialCount);
    lastFetchedAtRef.current = Date.now();
  }, [initialCount]);

  useEffect(() => {
    let active = true;

    async function loadCount(): Promise<void> {
      if (stoppedRef.current || document.hidden) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const requestSeq = ++seqRef.current;
      lastFetchedAtRef.current = Date.now();
      try {
        const response = await fetch('/api/notifications/unread-count', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          stoppedRef.current = true;
          return;
        }
        if (!response.ok) return;
        const payload = (await response.json()) as UnreadCountPayload;
        const nextCount = payload.data?.totalCount;
        if (active && requestSeq === seqRef.current && payload.success && typeof nextCount === 'number') {
          setTotalCount(nextCount);
        }
      } catch {
        // Falha transitória de rede ou cancelamento mantém o último contador exibido.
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
      abortRef.current?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return totalCount;
}
