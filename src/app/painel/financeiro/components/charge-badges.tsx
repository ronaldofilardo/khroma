'use client';

import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';
import { Badge } from '@/design-system/primitives/badge';

type BadgeTone = 'neutral' | 'notice' | 'warning' | 'success' | 'danger';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  EMITIDA: 'Emitida',
  PAGA: 'Paga',
  VENCIDA: 'Vencida',
  CANCELADA: 'Cancelada',
  ESTORNADA: 'Estornada',
};

const STATUS_TONE: Readonly<Record<string, BadgeTone>> = {
  EMITIDA: 'notice',
  PAGA: 'success',
  VENCIDA: 'danger',
  CANCELADA: 'neutral',
  ESTORNADA: 'warning',
};

/** Etapa do fluxo manual da 1ª licença (1ª licença cheia à vista). */
const ACTIVATION_STEP_LABEL: Readonly<Record<string, string>> = {
  SOLICITACAO: '1ª licença: aguardando boleto do SUPORTE',
  BOLETO_ENVIADO: '1ª licença: boleto enviado — informe o pagamento',
  PAGO_INFORMADO: '1ª licença: pagamento informado — aguardando o SUPORTE',
  ATIVO: '1ª licença confirmada',
};

export function StatusBadge({ status }: { readonly status: string }) {
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{STATUS_LABEL[status] ?? status}</Badge>;
}

export function ChannelBadge({ channel }: { readonly channel: string }) {
  const isAsaas = channel === 'ASAAS';
  return (
    <Badge tone={isAsaas ? 'notice' : 'neutral'}>
      {isAsaas ? 'Asaas (+R$ 2,00)' : 'Canal próprio (taxa zero)'}
    </Badge>
  );
}

export function ActivationStepBadge({ step }: { readonly step: ActivationWorkflowStep | null }) {
  if (step === null) return null;
  return <Badge tone="notice">{ACTIVATION_STEP_LABEL[step] ?? step}</Badge>;
}
