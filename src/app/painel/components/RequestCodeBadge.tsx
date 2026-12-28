'use client';

import { useState } from 'react';

type BadgeProps = {
  readonly code?: string | null;
  readonly originCode?: string | null;
  readonly escalatedCode?: string | null;
};

export function RequestCodeBadge({ code, originCode, escalatedCode }: BadgeProps) {
  const [copied, setCopied] = useState(false);

  if (!code) {
    return <span className="text-[var(--color-text-muted)] text-[11px]">—</span>;
  }

  const copyCode = () => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <button
        type="button"
        onClick={copyCode}
        title={copied ? 'ID copiado' : `Copiar ID do Pedido ${code}`}
        className="inline-flex items-center gap-1 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] transition-colors"
      >
        <span>{code}</span>
        {copied && <span className="text-[11px] font-medium text-[var(--status-active-text)]">Copiado</span>}
      </button>
      {originCode && (
        <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
          Origem: {originCode}
        </span>
      )}
      {escalatedCode && (
        <span className="font-mono text-[11px] text-[var(--status-pending-text)]">
          Escalonado: {escalatedCode}
        </span>
      )}
    </div>
  );
}
