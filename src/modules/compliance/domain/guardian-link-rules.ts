import { ConflictError } from '@/server/errors';

export type GuardianLinkStage =
  | 'PENDENTE_VERIFICACAO'
  | 'ATIVO_VERIFICADO'
  | 'REVOGADO';

type GuardianLinkState = {
  readonly active: boolean;
  readonly verifiedAt: Date | null;
};

export function resolveGuardianLinkStage(link: GuardianLinkState): GuardianLinkStage {
  if (!link.active) return 'REVOGADO';
  return link.verifiedAt !== null ? 'ATIVO_VERIFICADO' : 'PENDENTE_VERIFICACAO';
}

export function assertCanVerifyGuardianLink(link: GuardianLinkState): void {
  if (!link.active) {
    throw new ConflictError('Vínculo de responsável já está revogado.');
  }
  if (link.verifiedAt !== null) {
    throw new ConflictError('Vínculo de responsável já foi verificado.');
  }
}

export function assertCanRevokeGuardianLink(link: GuardianLinkState): void {
  if (!link.active) {
    throw new ConflictError('Vínculo de responsável já está revogado.');
  }
}
