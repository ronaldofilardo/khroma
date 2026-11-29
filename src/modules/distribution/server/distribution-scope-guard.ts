import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Apuração, transição e painel de lotes são exclusivos do SUPORTE. */
export function assertSupportScope(session: Session): void {
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Operação exclusiva do SUPORTE.');
  }
}
