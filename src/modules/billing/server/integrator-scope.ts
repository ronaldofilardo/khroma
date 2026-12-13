import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/**
 * Escopo INTEGRADOR obrigatório para as rotinas do motor financeiro (R-09).
 * A sessão é a única fonte de identidade; nenhum identificador vem do cliente.
 */
export function assertIntegratorScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR') {
    throw new ForbiddenError('Operação exclusiva do Integrador.');
  }
}

/** Escopo SUPORTE: gera e emite o fechamento de cada integrador (F36.4, substitui R-09 neste fluxo). */
export function assertSupportScope(session: Session): void {
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Operação exclusiva do SUPORTE.');
  }
}
