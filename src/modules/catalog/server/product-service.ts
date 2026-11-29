import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { createProductInputSchema, updateProductInputSchema } from '@/modules/catalog/product-schemas';

// ---------------------------------------------------------------------------
// Produtos
// ---------------------------------------------------------------------------

/**
 * Produtos do catálogo: cadastro e edição básica (Sprint B, §6.1).
 * Código é canônico em maiúsculas e único por produto.
 */

export async function createProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = createProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { code: input.code.toUpperCase() },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError('Código de produto já cadastrado.');
    }

    const product = await tx.product.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        description: input.description ?? null,
        isHardware: input.isHardware ?? false,
        hasComodato: input.hasComodato ?? false,
        comodatoMonths: input.comodatoMonths ?? null,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      after: {
        code: product.code,
        name: product.name,
        isHardware: product.isHardware,
        hasComodato: product.hasComodato,
        comodatoMonths: product.comodatoMonths,
        active: product.active,
      },
    });

    return product;
  });
}

export async function updateProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = updateProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id: input.productId },
    });
    if (existing === null || existing.deletedAt !== null) {
      throw new NotFoundError('Produto não encontrado.');
    }

    const updated = await tx.product.update({
      where: { id: existing.id },
      data: {
        name: input.name ?? existing.name,
        description: input.description !== undefined ? input.description : existing.description,
        isHardware: input.isHardware !== undefined ? input.isHardware : existing.isHardware,
        hasComodato: input.hasComodato !== undefined ? input.hasComodato : existing.hasComodato,
        comodatoMonths:
          input.comodatoMonths !== undefined ? input.comodatoMonths : existing.comodatoMonths,
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_PRODUCT',
      entityType: 'Product',
      entityId: updated.id,
      before: {
        name: existing.name,
        description: existing.description,
        isHardware: existing.isHardware,
        hasComodato: existing.hasComodato,
        comodatoMonths: existing.comodatoMonths,
        active: existing.active,
      },
      after: {
        name: updated.name,
        description: updated.description,
        isHardware: updated.isHardware,
        hasComodato: updated.hasComodato,
        comodatoMonths: updated.comodatoMonths,
        active: updated.active,
      },
    });

    return updated;
  });
}
