import { ConflictError } from '@/server/errors';

export type LegalVersionStatusValue =
  | 'RASCUNHO'
  | 'PENDENTE_VALIDACAO_JURIDICA'
  | 'VIGENTE'
  | 'SUBSTITUIDA';

const VALID_LEGAL_VERSION_TRANSITIONS: Record<
  LegalVersionStatusValue,
  readonly LegalVersionStatusValue[]
> = {
  RASCUNHO: ['PENDENTE_VALIDACAO_JURIDICA'],
  PENDENTE_VALIDACAO_JURIDICA: ['VIGENTE', 'RASCUNHO'],
  VIGENTE: ['SUBSTITUIDA'],
  SUBSTITUIDA: [],
};

export function canTransitionLegalVersion(
  from: LegalVersionStatusValue,
  to: LegalVersionStatusValue,
): boolean {
  return VALID_LEGAL_VERSION_TRANSITIONS[from].includes(to);
}

export function assertCanTransitionLegalVersion(
  from: LegalVersionStatusValue,
  to: LegalVersionStatusValue,
): void {
  if (!canTransitionLegalVersion(from, to)) {
    throw new ConflictError(`Transição inválida de versão jurídica: ${from} → ${to}.`);
  }
}
