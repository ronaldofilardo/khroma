'use client';

import { useState } from 'react';
import { useQrFallbackScanner } from '@/hooks/use-qr-fallback-scanner';

export function LocationCheckinQrScanner({
  onCodeDetected,
  proofMode,
}: {
  readonly onCodeDetected: (code: string, method: 'QR_CODE' | 'SERIAL_MANUAL') => void;
  readonly proofMode: 'QR_CODE' | 'SERIAL_MANUAL';
}) {
  const [manualSerial, setManualSerial] = useState('');
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const scanner = useQrFallbackScanner({
    isPaused: proofMode !== 'QR_CODE' || !cameraEnabled,
    onDetected: (code) => onCodeDetected(code, 'QR_CODE'),
  });

  if (proofMode === 'SERIAL_MANUAL') {
    return (
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-[var(--text-primary)]">
          Número de série (prova manual mais fraca)
          <input
            value={manualSerial}
            onChange={(ev) => setManualSerial(ev.target.value)}
            placeholder="Digite o S/N do equipamento"
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-2 font-mono text-xs"
          />
        </label>
        <button
          type="button"
          disabled={!manualSerial.trim()}
          onClick={() => {
            onCodeDetected(manualSerial.trim(), 'SERIAL_MANUAL');
            setManualSerial('');
          }}
          className="rounded bg-[var(--accent-brand)] px-3 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] disabled:opacity-50"
        >
          Confirmar S/N
        </button>
      </div>
    );
  }

  if (!cameraEnabled) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-3 text-xs">
        <span className="text-[var(--text-secondary)]">Câmera QR pausada para não interferir na leitura de GPS.</span>
        <button
          type="button"
          onClick={() => setCameraEnabled(true)}
          className="shrink-0 rounded bg-[var(--accent-brand)] px-3 py-1.5 font-semibold text-[var(--accent-brand-contrast)]"
        >
          Ativar câmera QR
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-inset)]">
        <video ref={scanner.videoRef} playsInline muted className="h-44 w-full object-cover" aria-label="Leitor local de QR Code" />
        <button
          type="button"
          onClick={() => setCameraEnabled(false)}
          aria-label="Desativar câmera QR"
          className="absolute left-2 top-2 rounded bg-[var(--surface-card)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)]"
        >
          Desativar câmera
        </button>
        {scanner.hasTorch && (
          <button
            type="button"
            onClick={() => void scanner.toggleTorch()}
            aria-label="Alternar lanterna"
            className="absolute right-2 top-2 rounded bg-[var(--surface-card)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)]"
          >
            {scanner.torchActive ? 'Desligar luz' : 'Lanterna'}
          </button>
        )}
      </div>
      {scanner.usingJsFallback && (
        <p className="text-[11px] text-[var(--text-muted)]">Leitura JS local ativa (nenhuma imagem é enviada ou salva).</p>
      )}
      {scanner.cameraError && (
        <p className="text-xs text-[var(--status-danger-text)]">{scanner.cameraError}</p>
      )}
    </div>
  );
}
