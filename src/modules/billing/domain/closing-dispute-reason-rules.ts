export const DISPUTE_REASON_CODES = [
  'LICENCA_INATIVA',
  'EQUIPAMENTO_DEVOLVIDO',
  'VALOR_DIVERGENTE',
  'DUPLICIDADE',
  'CLIENTE_CANCELADO',
  'OUTRA',
] as const;

export type DisputeReasonCode = (typeof DISPUTE_REASON_CODES)[number];

const REASON_LABELS: Record<DisputeReasonCode, string> = {
  LICENCA_INATIVA: 'Licença inativa antes do período',
  EQUIPAMENTO_DEVOLVIDO: 'Equipamento devolvido ou recolhido',
  VALOR_DIVERGENTE: 'Valor divergente da tabela contratada',
  DUPLICIDADE: 'Cobrança em duplicidade',
  CLIENTE_CANCELADO: 'Cliente final cancelado antes do corte',
  OUTRA: 'Outra justificativa',
};

/** Valida motivo estruturado da contestação: OUTRA exige justificativa aberta (>= 5 chars). */
export function validateDisputeReason(
  reasonCode: DisputeReasonCode,
  reasonText?: string,
): { readonly ok: true; readonly reason: string } | { readonly ok: false; readonly error: string } {
  const trimmed = reasonText?.trim() ?? '';
  if (reasonCode === 'OUTRA') {
    if (trimmed.length < 5) {
      return { ok: false, error: 'Descreva o motivo da contestação (mínimo 5 caracteres).' };
    }
    return { ok: true, reason: trimmed.slice(0, 500) };
  }
  const label = REASON_LABELS[reasonCode];
  const combined = trimmed.length > 0 ? `${label}: ${trimmed}` : label;
  return { ok: true, reason: combined.slice(0, 500) };
}
