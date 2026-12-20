import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

async function hasAcceptedTerms(tx: TenantTransaction, session: Session): Promise<boolean> {
  if (typeof tx.acceptance?.count !== 'function') return false;
  const count = await tx.acceptance.count({
    where: { OR: [{ userId: session.userId }, { subjectEmail: session.email }] },
  });
  return count > 0;
}

async function resolveSupportSteps(tx: TenantTransaction): Promise<string[]> {
  const [products, licenses, managers] = await Promise.all([
    typeof tx.product?.count === 'function' ? tx.product.count({ where: { deletedAt: null } }) : 0,
    typeof tx.licensePrice?.count === 'function' ? tx.licensePrice.count() : 0,
    typeof tx.organization?.count === 'function'
      ? tx.organization.count({ where: { kind: 'PARCEIRA', managerId: null, deletedAt: null } })
      : 0,
  ]);
  const completed: string[] = [];
  if (products > 0) completed.push('CATALOG');
  if (licenses > 0) completed.push('LICENSES');
  if (managers > 0) completed.push('MANAGERS');
  return completed;
}

async function resolveGestorSteps(tx: TenantTransaction, session: Session): Promise<string[]> {
  const [accepted, integrators] = await Promise.all([
    hasAcceptedTerms(tx, session),
    typeof tx.organization?.count === 'function'
      ? tx.organization.count({ where: { managerId: session.organizationId, deletedAt: null } })
      : 0,
  ]);
  const completed: string[] = [];
  if (accepted) completed.push('TERMS');
  if (integrators > 0) completed.push('INTEGRATORS');
  return completed;
}

async function resolveIntegratorSteps(tx: TenantTransaction, session: Session): Promise<string[]> {
  const [accepted, asaasAccount, org, consumers] = await Promise.all([
    hasAcceptedTerms(tx, session),
    typeof tx.integratorAsaasAccount?.findUnique === 'function'
      ? tx.integratorAsaasAccount.findUnique({ where: { organizationId: session.organizationId }, select: { status: true } })
      : null,
    typeof tx.organization?.findUnique === 'function'
      ? tx.organization.findUnique({ where: { id: session.organizationId }, select: { paymentFlow: true } })
      : null,
    typeof tx.consumerAccount?.count === 'function'
      ? tx.consumerAccount.count({ where: { organizationId: session.organizationId, deletedAt: null } })
      : 0,
  ]);
  const completed: string[] = [];
  if (accepted) completed.push('TERMS');
  if (asaasAccount?.status === 'CONNECTED' || org?.paymentFlow === 'VIA_INTEGRADOR') completed.push('BILLING');
  if (consumers > 0) completed.push('CONSUMERS');
  return completed;
}

/** Deriva etapas de onboarding automaticamente a partir do estado real no banco. */
export async function resolveAutoCompletedSteps(
  tx: TenantTransaction,
  session: Session,
): Promise<string[]> {
  if (session.role === 'SUPORTE') return resolveSupportSteps(tx);
  if (session.role === 'GESTOR') return resolveGestorSteps(tx, session);
  if (session.role === 'INTEGRADOR') return resolveIntegratorSteps(tx, session);
  return [];
}
