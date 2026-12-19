import type { TenantTransaction } from '@/server/tenant-transaction';
import { ForbiddenError } from '@/server/errors';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { requiresAcceptance } from '@/modules/compliance/domain/acceptance-rules';
import {
  findAcceptedVersionIds,
  listCurrentVersionIds,
} from '@/modules/compliance/server/acceptance-queries';
import {
  hasVerifiedAcceptancesInRequest,
  markAcceptancesVerifiedInRequest,
} from '@/server/request-acceptance-cache';

/** Sem aceite, o usuário ainda pode aceitar, ler a própria sessão e sair. */
const EXEMPT_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  'compliance:accept',
  'session:read-own',
  'session:revoke',
]);

class AcceptanceRequiredError extends ForbiddenError {
  constructor() {
    super('Aceite os termos vigentes para continuar.');
    this.name = 'AcceptanceRequiredError';
  }
}

/**
 * Bloqueio no servidor (Fase 4). Roda dentro de toda transação de negócio:
 * gestor ou integrador com versão vigente não aceita não executa operação.
 * Dentro de uma mesma requisição RSC, evita repetir as queries após aprovação.
 */
export async function assertAcceptancesUpToDate(
  tx: TenantTransaction,
  session: Session,
  permission: Permission,
): Promise<void> {
  if (EXEMPT_PERMISSIONS.has(permission) || !requiresAcceptance(session.role)) return;
  if (hasVerifiedAcceptancesInRequest(session)) return;

  const currentIds = await listCurrentVersionIds(tx);
  if (currentIds.length === 0) {
    markAcceptancesVerifiedInRequest(session);
    return;
  }

  const accepted = await findAcceptedVersionIds(tx, session.userId, currentIds);
  if (currentIds.some((id) => !accepted.has(id))) {
    throw new AcceptanceRequiredError();
  }
  markAcceptancesVerifiedInRequest(session);
}
