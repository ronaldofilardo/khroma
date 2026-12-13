'use client';

import clsx from 'clsx';
import type { SimulatedSignalResult } from '@/modules/equipment/server/signal-simulator-service';

type Props = {
  readonly result?: SimulatedSignalResult;
};

export function SignalPayloadViewer({ result }: Props) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-subtle)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
        Selecione o cenário desejado e clique em <strong>Disparar Sinal do Simulador</strong> para visualizar o retorno da autorização.
      </div>
    );
  }

  const { signal, metadata } = result;
  const isAllowed = signal.actionForPartner === 'STREAMING_ALLOWED';

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">STATUS DA AUTORIZAÇÃO (VMS)</span>
          <div className="flex items-center gap-2 mt-1">
            <span className={clsx('h-3 w-3 rounded-full', isAllowed ? 'bg-[var(--status-active-text)] animate-pulse' : 'bg-[var(--status-danger-text)]')} />
            <span className={clsx('text-base font-bold', isAllowed ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]')}>
              {isAllowed ? '✅ STREAMING LIBERADO — FEED ATIVO' : '🛑 STREAMING CORTADO — FEED BLOQUEADO'}
            </span>
          </div>
        </div>
        <div className="text-xs font-mono rounded bg-[var(--color-surface-subtle)] px-2.5 py-1 text-[var(--color-text-secondary)]">
          Código: {signal.status}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3">
          <span className="font-semibold text-[var(--color-text-secondary)]">Hardware & Modelo:</span>
          <p className="font-medium text-[var(--color-text-primary)] mt-0.5">{metadata.productCode} — {metadata.hardwareModel}</p>
          <p className="text-[var(--color-text-secondary)] mt-1">S/N Físico: <code className="font-mono text-xs">{signal.serialNumber}</code></p>
        </div>

        <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3">
          <span className="font-semibold text-[var(--color-text-secondary)]">Vigência de Comodato (Integrador):</span>
          <p className="font-medium text-[var(--color-text-primary)] mt-0.5">
            {metadata.comodato.elapsedMonths}m decorridos / {metadata.comodato.remainingMonths}m restantes (Total: {metadata.comodato.totalMonths}m)
          </p>
          <div className="w-full bg-[var(--surface-inset)] h-2 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[var(--accent-brand)] h-2 rounded-full"
              style={{ width: `${Math.min(100, (metadata.comodato.elapsedMonths / metadata.comodato.totalMonths) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">Envelope JSON Enviado ao Parceiro (VMS):</span>
          <span className="text-[10px] text-[var(--color-text-secondary)]">HMAC SHA-256 Validated</span>
        </div>
        <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 font-mono text-xs text-[var(--text-primary)] leading-relaxed max-h-64">
          {JSON.stringify({ signal, service: metadata.serviceCode, product: metadata.productCode }, null, 2)}
        </pre>
      </div>
    </div>
  );
}
