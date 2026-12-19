'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type GeolocationReading = {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number;
  readonly capturedAt: string;
};

export function selectBetterReading(
  current: GeolocationReading | null,
  candidate: GeolocationReading,
): GeolocationReading {
  if (current === null) return candidate;
  return candidate.accuracyMeters < current.accuracyMeters ? candidate : current;
}

export function formatGeolocationError(code: number): string {
  if (code === 1) return 'Permissão de localização negada pelo dispositivo.';
  if (code === 2) return 'Posição indisponível. Tente em área aberta.';
  if (code === 3) return 'Tempo esgotado ao buscar sinal GPS.';
  return 'Falha ao obter localização do dispositivo.';
}

type CaptureOptions = {
  readonly timeoutMs?: number;
  readonly targetAccuracyMeters?: number;
};

/**
 * Leitura sob demanda de GPS (somente ao clique — zero rastreamento contínuo).
 * Retém a leitura de menor raio de incerteza até atingir a meta ou estourar `timeoutMs`.
 */
export function useGeolocationCapture(options: CaptureOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 15000;
  const targetAccuracyMeters = options.targetAccuracyMeters ?? 15;
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bestRef = useRef<GeolocationReading | null>(null);

  const [reading, setReading] = useState<GeolocationReading | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopWatch = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setCapturing(false);
  }, []);

  const capture = useCallback(() => {
    stopWatch();
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Geolocalização não suportada neste navegador.');
      return;
    }
    bestRef.current = null;
    setError(null);
    setCapturing(true);

    timerRef.current = setTimeout(() => {
      stopWatch();
      if (bestRef.current === null) setError(formatGeolocationError(3));
    }, timeoutMs);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const candidate: GeolocationReading = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
        };
        const best = selectBetterReading(bestRef.current, candidate);
        bestRef.current = best;
        setReading(best);
        if (best.accuracyMeters <= targetAccuracyMeters) stopWatch();
      },
      (geoError) => {
        stopWatch();
        if (bestRef.current === null) setError(formatGeolocationError(geoError.code));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: timeoutMs },
    );
  }, [stopWatch, targetAccuracyMeters, timeoutMs]);

  useEffect(() => stopWatch, [stopWatch]);

  return { reading, capturing, error, capture, cancel: stopWatch };
}
