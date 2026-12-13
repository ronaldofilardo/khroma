import type { TenantTransaction } from '@/server/tenant-transaction';
import { ForbiddenError } from '@/server/errors';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { getPendingVersions, requiresAcceptance } from '@/modules/compliance/domain/acceptance-rules';
import {
  findAcceptedVersionIds,
  listCurrentVersions,
} from '@/modules/compliance/server/acceptance-queries';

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
 */
export async function assertAcceptancesUpToDate(
  tx: TenantTransaction,
  session: Session,
  permission: Permission,
): Promise<void> {
  if (EXEMPT_PERMISSIONS.has(permission) || !requiresAcceptance(session.role)) return;

  const current = await listCurrentVersions(tx);
  const accepted = await findAcceptedVersionIds(
    tx,
    session.userId,
    current.map((version) => version.id),
  );
  if (getPendingVersions(current, accepted).length > 0) {
    throw new AcceptanceRequiredError();
  }
}
