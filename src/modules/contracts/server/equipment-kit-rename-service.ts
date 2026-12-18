import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';

const renameEquipmentKitSchema = z.object({
  kitId: z.string().uuid('Identificador do kit inválido.'),
  name: z
    .string()
    .trim()
    .min(2, 'Informe um nome com ao menos 2 caracteres.')
    .max(160, 'O nome do kit deve ter no máximo 160 caracteres.'),
});

/** Renomeia um kit existente pertencente ao Integrador autenticado. */
export async function renameEquipmentKit(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = renameEquipmentKitSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para renomear o kit.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const kit = await tx.equipmentKit.findFirst({
      where: { id: input.kitId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true, consumerAccountId: true },
    });
    if (kit === null) throw new NotFoundError('Kit não encontrado.');

    if (kit.name !== input.name) {
      await tx.equipmentKit.update({
        where: { id: kit.id },
        data: { name: input.name },
      });
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'RENAME_EQUIPMENT_KIT',
        entityType: 'EquipmentKit',
        entityId: kit.id,
        before: { name: kit.name },
        after: { name: input.name, consumerAccountId: kit.consumerAccountId },
      });
    }

    return { id: kit.id, name: input.name };
  });
}
