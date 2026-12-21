'use client';

import { useEffect, useRef, useState } from 'react';
import { useBarcodeScanner } from './use-barcode-scanner';

type QrFallbackOptions = {
  readonly onDetected: (code: string) => void;
  readonly isPaused?: boolean;
};

/**
 * Scanner QR 100% client-side e compatível com CSP estrita (sem Worker/WASM).
 * Usa `BarcodeDetector` nativo quando disponível e cai para `jsqr` em canvas offscreen
 * no iOS Safari e Firefox — nenhuma imagem é enviada ou armazenada.
 */
export function useQrFallbackScanner({ onDetected, isPaused = false }: QrFallbackOptions) {
  const scanner = useBarcodeScanner({ onDetected, isPaused });
  const [usingJsFallback, setUsingJsFallback] = useState(false);
  const cooldownRef = useRef(false);
  const onDetectedRef = useRef(onDetected);

  useEffect(() => { onDetectedRef.current = onDetected; }, [onDetected]);

  useEffect(() => {
    const hasNative =
      typeof window !== 'undefined' &&
      'BarcodeDetector' in window &&
      typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector === 'function';
    setUsingJsFallback(!hasNative);
    if (hasNative || !scanner.cameraActive || isPaused) return;

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    async function startFallbackLoop() {
      const { default: jsQR } = await import('jsqr');
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;

      intervalId = setInterval(() => {
        const video = scanner.videoRef.current;
        if (cooldownRef.current || !video || video.readyState < 2 || video.videoWidth === 0) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = context.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' });
        if (!decoded?.data) return;
        cooldownRef.current = true;
        onDetectedRef.current(decoded.data);
        setTimeout(() => { cooldownRef.current = false; }, 1400);
      }, 350);
    }

    void startFallbackLoop();
    return () => {
      cancelled = true;
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, [isPaused, scanner.cameraActive, scanner.videoRef]);

  return { ...scanner, usingJsFallback };
}
