import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { isIntegratorAsaasEnabled } from '@/modules/billing/domain/gestor-asaas-status-rules';

const uuidSchema = z.string().uuid('ID de integrador inválido.');

export type IntegratorAsaasTarget = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly usesAsaas: boolean;
};

export function assertAsaasEnabledForTarget(target: { readonly usesAsaas: boolean }): void {
  if (!target.usesAsaas) {
    throw new ForbiddenError(
      'O uso do Asaas não está habilitado para este integrador. Solicite a habilitação ao seu Gestor.',
    );
  }
}

export async function resolveIntegratorAsaasTarget(
  session: Session,
  requestedOrgId?: string,
): Promise<IntegratorAsaasTarget> {
  assertAuthorized(session, 'billing:asaas:manage');

  if (session.role === 'INTEGRADOR') {
    if (requestedOrgId && requestedOrgId !== session.organizationId) {
      throw new ForbiddenError('Você só pode configurar a conta Asaas da sua própria organização.');
    }
    const org = await executeTenantTransaction(session, 'billing:asaas:manage', (tx) =>
      tx.organization.findFirst({
        where: { id: session.organizationId, deletedAt: null },
        select: { id: true, name: true, paymentFlow: true, usesAsaas: true },
      }),
    );
    if (!org) throw new NotFoundError('Organização não encontrada.');
    return {
      integratorId: org.id,
      integratorName: org.name,
      usesAsaas: isIntegratorAsaasEnabled(org.paymentFlow, org.usesAsaas),
    };
  }

  const parsed = uuidSchema.safeParse(requestedOrgId);
  if (!parsed.success) {
    throw new ValidationError('Informe o identificador do integrador.');
  }
  const targetId = parsed.data;

  const org = await executeTenantTransaction(session, 'billing:asaas:manage', (tx) =>
    tx.organization.findFirst({
      where: {
        id: targetId,
        kind: 'PARCEIRA',
        deletedAt: null,
        users: { some: { role: 'INTEGRADOR', deletedAt: null } },
        ...(session.role === 'GESTOR' ? { managerId: session.organizationId } : {}),
      },
      select: { id: true, name: true, paymentFlow: true, usesAsaas: true },
    }),
  );
  if (!org) {
    throw new ForbiddenError('Integrador não encontrado ou fora da sua carteira.');
  }
  return {
    integratorId: org.id,
    integratorName: org.name,
    usesAsaas: isIntegratorAsaasEnabled(org.paymentFlow, org.usesAsaas),
  };
}
