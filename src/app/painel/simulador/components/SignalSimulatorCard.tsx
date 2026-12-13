'use client';

import { useActionState } from 'react';
import { simulateSignalAction } from '@/modules/equipment/server/signal-simulator-action';
import { initialSimulatorState } from '../types';
import { SignalPayloadViewer } from './SignalPayloadViewer';

const SCENARIOS = [
  { value: 'NORMAL', label: '1. Tudo em Dia — Comodato ativo e licença MON01 paga' },
  { value: 'INADIMPLENCIA_INTEGRADOR', label: '2. Inadimplência do Integrador — Boleto único Khroma atrasado' },
  { value: 'INADIMPLENCIA_CONSUMIDOR', label: '3. Inadimplência do Consumidor — Condomínio atrasado além da tolerância' },
  { value: 'TROCA_RMA', label: '4. Substituição por Defeito (RMA) — S/N avariado baixado' },
  { value: 'DESLIGADO_MANUAL', label: '5. Desligado Manualmente — Toggle desligado no painel' },
  { value: 'HARDWARE_INEXISTENTE', label: '6. S/N Inexistente — Não cadastrado pelo Suporte Khroma' },
];

export function SignalSimulatorCard() {
  const [state, formAction, isPending] = useActionState(simulateSignalAction, initialSimulatorState);

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="serialNumber" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Número de Série (S/N) do Totem TOT01:
            </label>
            <input
              id="serialNumber"
              name="serialNumber"
              type="text"
              defaultValue="TOT-2026-0042"
              className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm font-mono text-[var(--color-text-primary)]"
              placeholder="Ex: TOT-2026-0042"
              required
            />
          </div>

          <div>
            <label htmlFor="scenario" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Cenário Contratual & Financeiro para Simulação:
            </label>
            <select
              id="scenario"
              name="scenario"
              defaultValue="NORMAL"
              className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm text-[var(--color-text-primary)]"
            >
              {SCENARIOS.map((sc) => (
                <option key={sc.value} value={sc.value}>{sc.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Simulando e Avaliando...' : 'Transmitir Pulso & Simular Decisão'}
          </button>
        </div>
      </form>

      {state.message && (
        <div className={`rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      {state.result && <SignalPayloadViewer result={state.result} />}
    </div>
  );
}
