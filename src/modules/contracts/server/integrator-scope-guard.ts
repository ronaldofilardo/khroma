import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Painel é exclusivo do Integrador (escopo INTEGRADOR). */
export function assertIntegratorScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR') {
    throw new ForbiddenError('Painel exclusivo do Integrador.');
  }
}
