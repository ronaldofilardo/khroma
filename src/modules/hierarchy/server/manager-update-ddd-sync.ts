import { ValidationError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { parseValidDdds, upsertManagerDddRoutes } from './manager-ddd-route-service';

/**
 * Sincroniza as rotas DDD do Gestor após validar o payload.
 * String vazia limpa todas as rotas; string não-vazia sem DDD de 2 dígitos falha antes do deleteMany.
 */
export async function syncManagerDddsOnUpdate(
  tx: TenantTransaction,
  input: {
    readonly orgId: string;
    readonly region: string;
    readonly assignedDdds?: string;
  },
): Promise<{ readonly previousDdds?: string[]; readonly nextDdds?: string[] }> {
  if (input.assignedDdds === undefined) return {};

  const parsedDdds = parseValidDdds(input.assignedDdds);
  if (input.assignedDdds.trim() !== '' && parsedDdds.length === 0) {
    throw new ValidationError('Informe ao menos um DDD válido (2 dígitos) ou deixe em branco para limpar.');
  }

  const existingRoutes = await tx.dddRoute.findMany({
    where: { responsibleOrgId: input.orgId },
    select: { ddd: true },
    orderBy: { ddd: 'asc' },
  });
  await tx.dddRoute.deleteMany({ where: { responsibleOrgId: input.orgId } });

  if (parsedDdds.length > 0) {
    await upsertManagerDddRoutes(tx, input.orgId, input.region, parsedDdds.join(','), {
      allowReassign: true,
    });
  }

  return {
    previousDdds: existingRoutes.map((route) => route.ddd),
    nextDdds: parsedDdds,
  };
}

/** Monta os snapshots before/after de auditoria de atualização de Gestor. */
export function buildManagerAuditDiff(input: {
  readonly beforeOrg: { readonly name: string; readonly isDistributor: boolean; readonly commissionPercent: { toString(): string } };
  readonly afterOrg: { readonly name: string; readonly isDistributor: boolean; readonly commissionPercent: { toString(): string } };
  readonly titularBefore?: { readonly fullName: string; readonly email: string };
  readonly fullName: string;
  readonly email: string;
  readonly dddDiff: { readonly previousDdds?: string[]; readonly nextDdds?: string[] };
}) {
  return {
    before: {
      name: input.beforeOrg.name,
      isDistributor: input.beforeOrg.isDistributor,
      commissionPercent: input.beforeOrg.commissionPercent.toString(),
      fullName: input.titularBefore?.fullName ?? null,
      email: input.titularBefore?.email ?? null,
      ...(input.dddDiff.previousDdds !== undefined ? { assignedDdds: input.dddDiff.previousDdds } : {}),
    },
    after: {
      name: input.afterOrg.name,
      isDistributor: input.afterOrg.isDistributor,
      commissionPercent: input.afterOrg.commissionPercent.toString(),
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      ...(input.dddDiff.nextDdds !== undefined ? { assignedDdds: input.dddDiff.nextDdds } : {}),
    },
  };
}

/** Monta payload de atualização da organização do Gestor incluindo campos cadastrais opcionais. */
export function buildManagerOrgUpdateData(
  input: {
    readonly name: string;
    readonly isDistributor: boolean;
    readonly commissionPercent?: number;
    readonly cep?: string;
    readonly street?: string;
    readonly addressNumber?: string;
    readonly phone?: string;
    readonly registrationStatus?: string;
    readonly registrationStatusDate?: string;
  },
  fallbackCommission: unknown,
) {
  return {
    name: input.name,
    isDistributor: input.isDistributor,
    commissionPercent: input.commissionPercent ?? (fallbackCommission as number),
    ...(input.cep !== undefined ? { cep: input.cep } : {}),
    ...(input.street !== undefined ? { street: input.street } : {}),
    ...(input.addressNumber !== undefined ? { addressNumber: input.addressNumber } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.registrationStatus !== undefined ? { registrationStatus: input.registrationStatus } : {}),
    ...(input.registrationStatusDate !== undefined ? { registrationStatusDate: input.registrationStatusDate } : {}),
  };
}
