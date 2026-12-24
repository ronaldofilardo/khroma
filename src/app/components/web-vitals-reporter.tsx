'use client';

import { useReportWebVitals } from 'next/web-vitals';

const ALLOWED_METRICS = new Set(['CLS', 'FCP', 'FID', 'INP', 'LCP', 'TTFB']);

function sanitizePath(pathname: string): string {
  const clean = pathname.split('?')[0]?.split('#')[0] ?? '/';
  return clean
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
    .slice(0, 120);
}

/**
 * Reporter próprio de Core Web Vitals (sem script de terceiros, sem relaxar CSP).
 * Remove UUIDs e query strings do caminho antes de enviar (LGPD).
 */
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (!ALLOWED_METRICS.has(metric.name)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const payload = JSON.stringify({
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      path: sanitizePath(window.location.pathname),
    });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/vitals', blob);
      return;
    }

    void fetch('/api/vitals', {
      method: 'POST',
      body: payload,
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => {
      // Falha silenciosa: telemetria nunca deve interromper a navegação.
    });
  });

  return null;
}
