'use client';

import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  EMITIDA: 'Emitida',
  PAGA: 'Paga',
  VENCIDA: 'Vencida',
  CANCELADA: 'Cancelada',
  ESTORNADA: 'Estornada',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  EMITIDA: 'bg-blue-100 text-blue-800',
  PAGA: 'bg-emerald-100 text-emerald-800',
  VENCIDA: 'bg-red-100 text-red-800',
  CANCELADA: 'bg-gray-200 text-gray-700',
  ESTORNADA: 'bg-amber-100 text-amber-800',
};

/** Etapa do fluxo manual da 1ª licença (1ª licença cheia à vista). */
const ACTIVATION_STEP_LABEL: Readonly<Record<string, string>> = {
  SOLICITACAO: '1ª licença: aguardando boleto do SUPORTE',
  BOLETO_ENVIADO: '1ª licença: boleto enviado — informe o pagamento',
  PAGO_INFORMADO: '1ª licença: pagamento informado — aguardando o SUPORTE',
  ATIVO: '1ª licença confirmada',
};

export function StatusBadge({ status }: { readonly status: string }) {
  const fallback = 'bg-gray-200 text-gray-700';
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[status] ?? fallback}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function ChannelBadge({ channel }: { readonly channel: string }) {
  const isAsaas = channel === 'ASAAS';
  const style = isAsaas ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700';
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${style}`}>
      {isAsaas ? 'Asaas (+R$ 2,00)' : 'Canal próprio (taxa zero)'}
    </span>
  );
}

export function ActivationStepBadge({ step }: { readonly step: ActivationWorkflowStep | null }) {
  if (step === null) return null;
  return (
    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-medium text-indigo-800">
      {ACTIVATION_STEP_LABEL[step] ?? step}
    </span>
  );
}
