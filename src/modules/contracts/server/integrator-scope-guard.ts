import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Operação exclusiva do dono da conta Integradora (escopo INTEGRADOR). */
export function assertIntegratorScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR') {
    throw new ForbiddenError('Painel exclusivo do Integrador.');
  }
}

/** Leitura técnica compartilhada entre Integrador e sua equipe de campo (FUNCIONARIO). */
export function assertIntegratorTeamScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR' && session.scope !== 'FUNCIONARIO') {
    throw new ForbiddenError('Painel exclusivo do Integrador e equipe.');
  }
}
