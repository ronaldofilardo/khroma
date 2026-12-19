'use client';

import { useActionState } from 'react';
import { simulateSignalAction } from '@/modules/equipment/server/signal-simulator-action';
import type { SimulatorCatalogOption } from '@/modules/equipment/server/simulator-catalog-read';
import { initialSimulatorState } from '../types';
import { SignalPayloadViewer } from './SignalPayloadViewer';

const SCENARIOS = [
  { value: 'NORMAL', label: '1. Tudo em Dia — Comodato e licença pagos' },
  { value: 'CAMERA_TERCEIRO', label: '2. Câmera Terceiro (Não-Khroma) — Paga e ativa' },
  { value: 'COMODATO_VENCIDO', label: '3. Comodato/Serviço em Atraso — Bloqueio unificado' },
  { value: 'INADIMPLENCIA_INTEGRADOR', label: '4. Inadimplência do Integrador — Fechamento vencido' },
  { value: 'INADIMPLENCIA_CONSUMIDOR', label: '5. Inadimplência do Consumidor — Conta bloqueada' },
  { value: 'TROCA_RMA', label: '6. Substituição por Defeito (RMA) — S/N avariado' },
  { value: 'DESLIGADO_MANUAL', label: '7. Desligado Manualmente — Toggle desligado' },
  { value: 'HARDWARE_INEXISTENTE', label: '8. S/N Khroma Inexistente — Não cadastrado' },
  { value: 'REAL', label: '9. Consulta Real no Banco (Inventário + AccessBlock)' },
];

type Props = {
  readonly products: readonly SimulatorCatalogOption[];
  readonly initialSerialNumber?: string;
  readonly initialScenario?: string;
};

export function SignalSimulatorCard({ products, initialSerialNumber, initialScenario }: Props) {
  const [state, formAction, isPending] = useActionState(simulateSignalAction, initialSimulatorState);
  const hardwares = products.filter((prod) => prod.isHardware);
  const services = products.filter((prod) => !prod.isHardware);

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="serialNumber" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Identificador / S/N do Equipamento:
            </label>
            <input id="serialNumber" name="serialNumber" type="text" defaultValue={initialSerialNumber ?? 'TOT-2026-0042'} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm font-mono text-[var(--color-text-primary)]" />
          </div>
          <div>
            <label htmlFor="scenario" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Cenário Contratual & Financeiro:
            </label>
            <select id="scenario" name="scenario" defaultValue={initialScenario ?? 'NORMAL'} className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm text-[var(--color-text-primary)]">
              {SCENARIOS.map((sc) => <option key={sc.value} value={sc.value}>{sc.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="productCode" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Produto Hardware (Catálogo):
            </label>
            <select id="productCode" name="productCode" defaultValue={hardwares[0]?.code ?? 'KME-0202'} className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm text-[var(--color-text-primary)]">
              <option value="TERCEIRO">Equipamento Terceiro (Não-Khroma)</option>
              {hardwares.map((hw) => <option key={hw.code} value={hw.code}>{hw.code} — {hw.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="serviceCode" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              Serviço XEQMATE (Catálogo):
            </label>
            <select id="serviceCode" name="serviceCode" defaultValue={services[0]?.code ?? 'KMS-0104'} className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-sm text-[var(--color-text-primary)]">
              {services.map((srv) => <option key={srv.code} value={srv.code}>{srv.code} — {srv.name}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[var(--color-text-primary)]">
            <span className="font-semibold">Origem:</span>
            <label className="flex items-center gap-1"><input type="radio" name="hardwareOrigin" value="KHROMA" defaultChecked /> Khroma</label>
            <label className="flex items-center gap-1"><input type="radio" name="hardwareOrigin" value="THIRD_PARTY" /> Terceiro</label>
          </div>
          <button type="submit" disabled={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors">
            {isPending ? 'Avaliando Sinal...' : 'Transmitir Pulso & Simular XEQMATE'}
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
