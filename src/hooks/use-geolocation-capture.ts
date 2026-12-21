'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatGeolocationError, INSECURE_CONTEXT_ERROR, selectBetterReading,
  shouldFallbackToCoarse, toGeolocationReading, type GeolocationReading,
} from './geolocation-reading';

export { formatGeolocationError, INSECURE_CONTEXT_ERROR, selectBetterReading, shouldFallbackToCoarse, type GeolocationReading };

type CaptureOptions = { readonly timeoutMs?: number; readonly targetAccuracyMeters?: number };

/**
 * Leitura única sob demanda de GPS (ao abrir o check-in ou ao clicar em capturar —
 * zero rastreamento contínuo). Usa fallback coarse quando alta precisão falha.
 */
export function useGeolocationCapture(options: CaptureOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 15000;
  const highAccuracyTimeoutMs = Math.min(timeoutMs, 6000);
  const targetAccuracyMeters = options.targetAccuracyMeters ?? 15;
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bestRef = useRef<GeolocationReading | null>(null);
  const captureSeqRef = useRef(0);
  const [reading, setReading] = useState<GeolocationReading | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearActiveWatch = useCallback(() => {
    if (timerRef.current !== null) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const stopWatch = useCallback(() => {
    captureSeqRef.current += 1;
    clearActiveWatch();
    setCapturing(false);
  }, [clearActiveWatch]);

  const runCoarseFallback = useCallback((seq: number, fallbackCode: number) => {
    clearActiveWatch();
    if (captureSeqRef.current !== seq || bestRef.current !== null) { setCapturing(false); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (captureSeqRef.current !== seq) return;
        const best = selectBetterReading(bestRef.current, toGeolocationReading(position));
        bestRef.current = best;
        setReading(best);
        setCapturing(false);
      },
      (geoError) => {
        if (captureSeqRef.current !== seq) return;
        setCapturing(false);
        if (bestRef.current === null) setError(formatGeolocationError(geoError.code || fallbackCode));
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 15000 },
    );
  }, [clearActiveWatch]);

  const capture = useCallback(() => {
    stopWatch();
    if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined' && !window.isSecureContext) { setError(INSECURE_CONTEXT_ERROR); return; }
    if (typeof navigator === 'undefined' || !navigator.geolocation) { setError('Geolocalização não suportada neste navegador.'); return; }
    captureSeqRef.current += 1;
    const seq = captureSeqRef.current;
    bestRef.current = null;
    setError(null);
    setCapturing(true);
    timerRef.current = setTimeout(() => {
      if (captureSeqRef.current !== seq) return;
      if (bestRef.current !== null) { stopWatch(); return; }
      runCoarseFallback(seq, 3);
    }, highAccuracyTimeoutMs);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (captureSeqRef.current !== seq) return;
        const best = selectBetterReading(bestRef.current, toGeolocationReading(position));
        bestRef.current = best;
        setReading(best);
        if (best.accuracyMeters <= targetAccuracyMeters) stopWatch();
      },
      (geoError) => {
        if (captureSeqRef.current !== seq) return;
        if (bestRef.current !== null) { stopWatch(); return; }
        if (shouldFallbackToCoarse(geoError.code)) { runCoarseFallback(seq, geoError.code); return; }
        stopWatch();
        setError(formatGeolocationError(geoError.code));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: highAccuracyTimeoutMs },
    );
  }, [highAccuracyTimeoutMs, runCoarseFallback, stopWatch, targetAccuracyMeters]);

  useEffect(() => stopWatch, [stopWatch]);

  return { reading, capturing, error, capture, cancel: stopWatch };
}
