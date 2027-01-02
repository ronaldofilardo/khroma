'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatGeolocationError, INSECURE_CONTEXT_ERROR, selectBetterReading,
  shouldFallbackToCoarse, toGeolocationReading, type GeolocationReading,
} from './geolocation-reading';

export { formatGeolocationError, INSECURE_CONTEXT_ERROR, selectBetterReading, shouldFallbackToCoarse, type GeolocationReading };

type CaptureOptions = { readonly timeoutMs?: number; readonly targetAccuracyMeters?: number };
type GeoCaptureState =
  | { readonly status: 'idle' }
  | { readonly status: 'capturing'; readonly reading: GeolocationReading | null }
  | { readonly status: 'success'; readonly reading: GeolocationReading }
  | { readonly status: 'error'; readonly message: string };

/**
 * Leitura única sob demanda de GPS com estado por união discriminada
 * (nunca mantém leitura antiga e erro ativos simultaneamente).
 */
export function useGeolocationCapture(options: CaptureOptions = {}) {
  const highAccuracyTimeoutMs = Math.min(options.timeoutMs ?? 15000, 6000);
  const targetAccuracyMeters = options.targetAccuracyMeters ?? 15;
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bestRef = useRef<GeolocationReading | null>(null);
  const captureSeqRef = useRef(0);
  const [state, setState] = useState<GeoCaptureState>({ status: 'idle' });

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
    setState((prev) =>
      prev.status === 'capturing'
        ? prev.reading ? { status: 'success', reading: prev.reading } : { status: 'idle' }
        : prev,
    );
  }, [clearActiveWatch]);

  const runCoarseFallback = useCallback((seq: number, fallbackCode: number) => {
    clearActiveWatch();
    if (captureSeqRef.current !== seq || bestRef.current !== null) { stopWatch(); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (captureSeqRef.current !== seq) return;
        const best = selectBetterReading(bestRef.current, toGeolocationReading(position));
        bestRef.current = best;
        setState({ status: 'success', reading: best });
      },
      (geoError) => {
        if (captureSeqRef.current !== seq) return;
        if (bestRef.current !== null) { setState({ status: 'success', reading: bestRef.current }); return; }
        setState({ status: 'error', message: formatGeolocationError(geoError.code || fallbackCode) });
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 15000 },
    );
  }, [clearActiveWatch, stopWatch]);

  const capture = useCallback(() => {
    clearActiveWatch();
    captureSeqRef.current += 1;
    if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined' && !window.isSecureContext) {
      setState({ status: 'error', message: INSECURE_CONTEXT_ERROR }); return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setState({ status: 'error', message: 'Geolocalização não suportada neste navegador.' }); return;
    }
    const seq = captureSeqRef.current;
    bestRef.current = null;
    setState({ status: 'capturing', reading: null });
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
        if (best.accuracyMeters <= targetAccuracyMeters) {
          clearActiveWatch();
          setState({ status: 'success', reading: best });
        } else {
          setState({ status: 'capturing', reading: best });
        }
      },
      (geoError) => {
        if (captureSeqRef.current !== seq) return;
        if (bestRef.current !== null) { stopWatch(); return; }
        if (shouldFallbackToCoarse(geoError.code)) { runCoarseFallback(seq, geoError.code); return; }
        clearActiveWatch();
        setState({ status: 'error', message: formatGeolocationError(geoError.code) });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: highAccuracyTimeoutMs },
    );
  }, [clearActiveWatch, highAccuracyTimeoutMs, runCoarseFallback, stopWatch, targetAccuracyMeters]);

  useEffect(() => () => { captureSeqRef.current += 1; clearActiveWatch(); }, [clearActiveWatch]);

  const reading = state.status === 'success' || state.status === 'capturing' ? state.reading : null;
  const capturing = state.status === 'capturing';
  const error = state.status === 'error' ? state.message : null;
  return { reading, capturing, error, capture, cancel: stopWatch };
}
