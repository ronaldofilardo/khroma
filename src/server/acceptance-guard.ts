import type { TenantTransaction } from '@/server/tenant-transaction';
import { ForbiddenError } from '@/server/errors';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { requiresAcceptance } from '@/modules/compliance/domain/acceptance-policy-rules';
import {
  findAcceptedVersionIds,
  listCurrentVersionIds,
  resolveRequiredTypesForSession,
} from '@/modules/compliance/server/acceptance-queries';
import {
  hasVerifiedAcceptancesInRequest,
  markAcceptancesVerifiedInRequest,
} from '@/server/request-acceptance-cache';

/**
 * Sem aceite, o usuário ainda pode aceitar, ler a própria sessão e sair.
 * `compliance:manage` permanece liberado para evitar deadlock do SUPORTE
 * na administração de documentos de compliance e setup de MFA.
 */
const EXEMPT_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  'compliance:accept',
  'compliance:manage',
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
 * Bloqueio no servidor: todo perfil com aceite obrigatório (exceto ESTOQUISTA)
 * e versão VIGENTE pendente é impedido de executar operações de negócio.
 */
export async function assertAcceptancesUpToDate(
  tx: TenantTransaction,
  session: Session,
  permission: Permission,
): Promise<void> {
  if (EXEMPT_PERMISSIONS.has(permission) || !requiresAcceptance(session.role)) return;
  if (hasVerifiedAcceptancesInRequest(session)) return;

  const requiredTypes = await resolveRequiredTypesForSession(tx, session);
  const currentIds = await listCurrentVersionIds(tx, requiredTypes);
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
