'use client';

import { useState } from 'react';

type ManualSerialInputProps = {
  readonly onSubmitSerial: (serial: string) => void;
  readonly isPending: boolean;
};

export function ManualSerialInput({ onSubmitSerial, isPending }: ManualSerialInputProps) {
  const [manualValue, setManualValue] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = manualValue.trim();
    if (!trimmed) return;
    onSubmitSerial(trimmed);
    setManualValue('');
  };

  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="w-full text-center text-xs font-semibold text-[var(--status-info-text)] hover:text-[var(--status-info-text)] py-1 transition-colors"
      >
        ⌨️ Etiqueta rasgada? Digitar S/N manualmente
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between">
        <label htmlFor="manual-serial-input" className="text-xs font-bold text-[var(--color-text-primary)]">
          Digitação Manual de Serial
        </label>
        <button
          type="button"
          onClick={() => setIsExpanded(false)}
          className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          ✕ Fechar
        </button>
      </div>

      <div className="flex gap-2">
        <input
          id="manual-serial-input"
          type="text"
          value={manualValue}
          onChange={(event) => setManualValue(event.target.value)}
          placeholder="Ex: XT01-2026-0001"
          required
          className="flex-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs font-mono text-[var(--color-text-primary)] focus:border-[var(--status-info-border)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isPending || !manualValue.trim()}
          className="rounded-lg bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
        >
          {isPending ? 'Gravando...' : 'Adicionar'}
        </button>
      </div>
    </form>
  );
}
