'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type ScannerOptions = {
  readonly onDetected: (code: string) => void;
  readonly isPaused?: boolean;
};

type BarcodeDetectorShape = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ readonly rawValue: string }>>;
};

export function useBarcodeScanner({ onDetected, isPaused = false }: ScannerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [torchActive, setTorchActive] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const cooldownRef = useRef(false);
  const onDetectedRef = useRef(onDetected);

  useEffect(() => { onDetectedRef.current = onDetected; }, [onDetected]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && hasTorch) {
      const nextTorch = !torchActive;
      try {
        await track.applyConstraints({ advanced: [{ torch: nextTorch } as unknown as MediaTrackConstraintSet] });
        setTorchActive(nextTorch);
      } catch {
        // Falha silenciosa
      }
    }
  }, [hasTorch, torchActive]);

  useEffect(() => {
    let cancel = false;
    let timerId: ReturnType<typeof setInterval> | null = null;

    async function initCamera() {
      if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || isPaused) {
        stopCamera();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 } },
        });
        if (cancel) {
          stream.getTracks().forEach((trk) => trk.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        setCameraError(null);
        const track = stream.getVideoTracks()[0];
        const capabilities = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setHasTorch(Boolean(capabilities?.torch));

        const GlobalDetector = (window as unknown as { BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorShape }).BarcodeDetector;
        if (GlobalDetector) {
          const detector = new GlobalDetector({ formats: ['qr_code', 'code_128', 'code_39', 'data_matrix'] });
          timerId = setInterval(async () => {
            if (cooldownRef.current || !videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const detectedList = await detector.detect(videoRef.current);
              if (detectedList.length > 0 && detectedList[0]?.rawValue) {
                cooldownRef.current = true;
                onDetectedRef.current(detectedList[0].rawValue);
                setTimeout(() => { cooldownRef.current = false; }, 1400);
              }
            } catch {
              // Frame ignorado
            }
          }, 250);
        }
      } catch (err) {
        if (cancel) return;
        setCameraError(err instanceof Error ? err.message : 'Falha ao acessar câmera');
      }
    }

    void initCamera();
    return () => {
      cancel = true;
      if (timerId) clearInterval(timerId);
      stopCamera();
    };
  }, [isPaused, stopCamera]);

  return { videoRef, cameraActive, cameraError, hasTorch, torchActive, toggleTorch };
}
