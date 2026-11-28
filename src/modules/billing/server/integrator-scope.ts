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
