'use client';

import { useState } from 'react';
import { AcademyIcon } from './icons';

type CopyStatus = 'idle' | 'copied' | 'error';

const STATUS_LABEL: Record<CopyStatus, string> = {
  idle: 'Copiar',
  copied: 'Copiado!',
  error: 'Falha ao copiar',
};

/** Bloco de texto copiável (modelos de mensagem, etc.). */
export function CopyBlock({ label, text }: { label: string; text: string }) {
  const [status, setStatus] = useState<CopyStatus>('idle');

  async function copyMessageText() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      window.setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
      window.setTimeout(() => setStatus('idle'), 3000);
    }
  }

  return (
    <div className="academy-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--academy-border)] px-4 py-3">
        <p className="text-sm font-semibold text-[var(--academy-text)]">{label}</p>
        <button
          type="button"
          onClick={copyMessageText}
          className="academy-btn academy-btn-ghost !px-3 !py-1.5 !text-xs"
        >
          <AcademyIcon name={status === 'copied' ? 'check' : status === 'error' ? 'alert' : 'copy'} className="h-4 w-4" />
          <span>{STATUS_LABEL[status]}</span>
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {status === 'idle' ? '' : STATUS_LABEL[status]}
        </span>
      </div>
      <pre className="academy-code m-3 p-3">{text}</pre>
    </div>
  );
}
