import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { findCurrentDeadlineConfig } from '@/modules/billing/domain/closing-deadline-rules';
import { validateDeadlineValues } from '@/modules/billing/domain/closing-deadline-validation-rules';

/**
 * Prazos do fechamento configurados pelo SUPORTE (F36.3).
 * Versionado: cada nova vigência fecha a anterior, como a política de inadimplência.
 */

const deadlineDaysSchema = z.coerce
  .number()
  .int('Informe um número inteiro de dias.')
  .min(0, 'Os dias não podem ser negativos.')
  .max(60, 'Os dias devem estar entre 0 e 60.');

const createDeadlineConfigInputSchema = z.object({
  contestationDays: deadlineDaysSchema,
  minDaysBeforeDue: deadlineDaysSchema,
  validFrom: z.coerce.date(),
});

export async function createDeadlineConfig(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:policy:manage');

  const parsed = createDeadlineConfigInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para prazos de fechamento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const valuesError = validateDeadlineValues(input);
  if (valuesError !== null) {
    throw new ValidationError(valuesError, { contestationDays: [valuesError] });
  }

  return executeTenantTransaction(session, 'config:policy:manage', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('support_deadline_config_version'))`;
    }
    const configs = await tx.supportDeadlineConfig.findMany({
      select: {
        id: true,
        version: true,
        contestationDays: true,
        minDaysBeforeDue: true,
        validFrom: true,
        validTo: true,
      },
    });
    const current = findCurrentDeadlineConfig(configs, new Date());

    if (current !== null && input.validFrom.getTime() <= current.validFrom.getTime()) {
      const message = 'A nova vigência deve começar depois do início da vigência atual.';
      throw new ValidationError(message, { validFrom: [message] });
    }

    const lastVersion = await tx.supportDeadlineConfig.aggregate({ _max: { version: true } });
    const version = (lastVersion._max.version ?? 0) + 1;

    if (typeof tx.supportDeadlineConfig.updateMany === 'function') {
      await tx.supportDeadlineConfig.updateMany({
        where: { validTo: null, validFrom: { lte: input.validFrom } },
        data: { validTo: input.validFrom },
      });
    } else if (current !== null) {
      await tx.supportDeadlineConfig.update({
        where: { id: current.id },
        data: { validTo: input.validFrom },
      });
    }

    const created = await tx.supportDeadlineConfig.create({
      data: {
        version,
        contestationDays: input.contestationDays,
        minDaysBeforeDue: input.minDaysBeforeDue,
        validFrom: input.validFrom,
        createdBy: session.userId,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_DEADLINE_CONFIG',
      entityType: 'SupportDeadlineConfig',
      entityId: created.id,
      before:
        current === null
          ? null
          : { version: current.version, validFrom: current.validFrom, validTo: null },
      after: {
        version,
        contestationDays: input.contestationDays,
        minDaysBeforeDue: input.minDaysBeforeDue,
        validFrom: input.validFrom,
      },
    });

    return created;
  });
}
