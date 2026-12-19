'use client';

import clsx from 'clsx';
import type { SimulatedSignalResult } from '@/modules/equipment/server/signal-simulator-service';

type Props = { readonly result?: SimulatedSignalResult };

export function SignalPayloadViewer({ result }: Props) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-subtle)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
        Selecione o cenário e clique em <strong>Transmitir Pulso &amp; Simular XEQMATE</strong> para visualizar o envelope lógico.
      </div>
    );
  }

  const { signal, envelope, metadata } = result;
  const isAllowed = signal.actionForPartner === 'STREAMING_ALLOWED';
  const sigLabel = envelope.signatureMode === 'HMAC_SHA256'
    ? 'HMAC-SHA256 (Produção)'
    : 'Assinatura Simulada (Dev)';

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">DECISÃO NO APP XEQMATE</span>
          <div className="flex items-center gap-2 mt-1">
            <span className={clsx('h-3 w-3 rounded-full', isAllowed ? 'bg-[var(--status-active-text)]' : 'bg-[var(--status-danger-text)]')} />
            <span className={clsx('text-base font-bold', isAllowed ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]')}>
              {isAllowed ? 'Imagens liberadas para o cliente' : 'Feed cortado — processamento bloqueado'}
            </span>
          </div>
        </div>
        <div className="text-xs font-mono rounded bg-[var(--color-surface-subtle)] px-2.5 py-1 text-[var(--color-text-secondary)]">
          Status: {signal.status}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3">
          <span className="font-semibold text-[var(--color-text-secondary)]">Alvo &amp; Origem:</span>
          <p className="font-medium text-[var(--color-text-primary)] mt-0.5">{metadata.productCode} + {metadata.serviceCode}</p>
          <p className="text-[var(--color-text-secondary)] mt-1">Origem: {metadata.hardwareOrigin === 'THIRD_PARTY' ? 'Equipamento Terceiro' : 'Hardware Khroma'} ({signal.serialNumber})</p>
        </div>
        <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3">
          <span className="font-semibold text-[var(--color-text-secondary)]">Janela TTL &amp; Comodato:</span>
          <p className="font-medium text-[var(--color-text-primary)] mt-0.5">
            {metadata.comodato.elapsedMonths}m / {metadata.comodato.totalMonths}m ({metadata.comodato.remainingMonths}m restantes)
          </p>
          <p className="text-[var(--color-text-secondary)] mt-1">Válido até: {new Date(signal.validUntil).toLocaleString('pt-BR')}</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">Envelope Técnico Assinado (XEQMATE):</span>
          <span className="text-[11px] font-mono text-[var(--color-text-secondary)]">{sigLabel}</span>
        </div>
        <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-4 font-mono text-xs text-[var(--text-primary)] leading-relaxed max-h-72">
          {JSON.stringify(envelope, null, 2)}
        </pre>
      </div>
    </div>
  );
}
