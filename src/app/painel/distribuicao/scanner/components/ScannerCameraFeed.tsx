'use client';

import type { RefObject } from 'react';

type ScannerCameraFeedProps = {
  readonly videoRef: RefObject<HTMLVideoElement | null>;
  readonly cameraActive: boolean;
  readonly cameraError: string | null;
  readonly hasTorch: boolean;
  readonly torchActive: boolean;
  readonly onToggleTorch: () => void;
};

export function ScannerCameraFeed({
  videoRef,
  cameraActive,
  cameraError,
  hasTorch,
  torchActive,
  onToggleTorch,
}: ScannerCameraFeedProps) {
  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-xl overflow-hidden border border-[var(--color-border-subtle)] bg-black shadow-inner flex items-center justify-center">
      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          cameraActive ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {cameraActive && (
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
          <div className="w-56 h-56 border-2 border-dashed border-[var(--status-info-border)] rounded-2xl relative animate-pulse shadow-[0_0_20px_rgba(99,102,241,0.3)]">
            <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-[var(--status-info-border)] rounded-tl-lg" />
            <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-[var(--status-info-border)] rounded-tr-lg" />
            <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-[var(--status-info-border)] rounded-bl-lg" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-[var(--status-info-border)] rounded-br-lg" />
          </div>
          <span className="mt-3 px-2.5 py-1 rounded bg-black/60 text-[11px] font-semibold text-[var(--text-inverse)] tracking-wide backdrop-blur-sm">
            Aponte a câmera para o QR Code / Código
          </span>
        </div>
      )}

      {hasTorch && cameraActive && (
        <button
          type="button"
          onClick={onToggleTorch}
          className={`absolute top-3 right-3 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md transition-colors ${
            torchActive
              ? 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] ring-2 ring-[var(--status-pending-text)]'
              : 'bg-[var(--surface-scrim)] text-[var(--text-inverse)] hover:opacity-90'
          }`}
        >
          {torchActive ? 'Lanterna Ligada' : 'Ligar Lanterna'}
        </button>
      )}

      {cameraError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-[var(--surface-scrim)] text-center">
          <svg
            className="mb-2 h-7 w-7 text-[var(--status-danger-text)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h3l2-3h8l2 3h3v13H3V7z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
          <p className="text-xs font-bold text-[var(--status-danger-text)] mb-1">Acesso à câmera bloqueado</p>
          <p className="text-[11px] text-[var(--color-text-muted)] max-w-xs">{cameraError}</p>
        </div>
      )}
    </div>
  );
}
