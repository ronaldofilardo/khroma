import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getPolicyDaysValidationError } from '@/modules/catalog/domain/delinquency-policy-rules';
import {
  findCurrentPolicy,
  getVigencyConflictError,
} from '@/modules/catalog/domain/catalog-vigency-rules';
import { createDelinquencyPolicyInputSchema } from '@/modules/catalog/delinquency-policy-schemas';

/**
 * Política de inadimplência versionada (Sprint B, §6.1, Q-07).
 * Cada nova vigência fecha a anterior; a versão é incrementada por lote.
 */

export async function createDelinquencyPolicy(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:policy:manage');

  const parsed = createDelinquencyPolicyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para política de inadimplência.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  const daysError = getPolicyDaysValidationError(input);
  if (daysError !== null) {
    throw new ValidationError(daysError, { blockAfterDays: [daysError] });
  }

  return executeTenantTransaction(session, 'config:policy:manage', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('delinquency_policy_version'))`;
    }
    const policies = await tx.delinquencyPolicy.findMany({
      select: { id: true, version: true, validFrom: true, validTo: true },
    });
    const current = findCurrentPolicy(policies, new Date());
    const conflict = getVigencyConflictError(
      input.validFrom,
      current === null ? null : { validFrom: current.validFrom, validTo: current.validTo },
    );
    if (conflict !== null) {
      throw new ValidationError(conflict, { validFrom: [conflict] });
    }

    const lastVersion = await tx.delinquencyPolicy.aggregate({ _max: { version: true } });
    const version = (lastVersion._max.version ?? 0) + 1;

    if (typeof tx.delinquencyPolicy.updateMany === 'function') {
      await tx.delinquencyPolicy.updateMany({
        where: { validTo: null, validFrom: { lte: input.validFrom } },
        data: { validTo: input.validFrom },
      });
    } else if (current !== null) {
      await tx.delinquencyPolicy.update({
        where: { id: current.id },
        data: { validTo: input.validFrom },
      });
    }

    const policy = await tx.delinquencyPolicy.create({
      data: {
        version,
        blockAfterDays: input.blockAfterDays,
        toleranceDays: input.toleranceDays,
        validFrom: input.validFrom,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_DELINQUENCY_POLICY',
      entityType: 'DelinquencyPolicy',
      entityId: policy.id,
      before:
        current === null
          ? null
          : { version: current.version, validFrom: current.validFrom, validTo: null },
      after: {
        version,
        blockAfterDays: input.blockAfterDays,
        toleranceDays: input.toleranceDays,
        validFrom: input.validFrom,
      },
    });

    return policy;
  });
}
