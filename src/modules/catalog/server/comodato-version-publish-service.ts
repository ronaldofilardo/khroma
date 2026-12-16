import { Prisma } from '@prisma/client';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { publishComodatoVersionInputSchema } from '@/modules/catalog/comodato-version-schemas';
import {
  hasComodatoPriceChanges,
  validateComodatoEffectiveDate,
} from '@/modules/catalog/domain/comodato-version-rules';
import {
  buildCurrentMapFromLicensePrices,
  buildMergedSnapshot,
  syncSnapshotToLicensePrices,
} from './comodato-license-sync';

const COMODATO_VERSION_LOCK_KEY = 742091;

/**
 * Publica nova versão da tabela de comodato (24/36/48) e sincroniza `license_prices`.
 * Registra histórico completo e auditoria (R-34, R-47).
 */
export async function publishComodatoVersion(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:license-price:manage');

  const parsed = publishComodatoVersionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para versão de comodato.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  try {
    return await executeTenantTransaction(session, 'config:license-price:manage', async (tx) => {
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${COMODATO_VERSION_LOCK_KEY})`;
      }

      const [products, currentVersion, openPrices, maxVersionAgg] = await Promise.all([
        tx.product.findMany({ where: { deletedAt: null }, select: { id: true } }),
        tx.comodatoPriceVersion.findFirst({ where: { validTo: null }, orderBy: { version: 'desc' } }),
        tx.licensePrice.findMany({
          where: { validTo: null, product: { deletedAt: null } },
          select: { id: true, productId: true, termMonths: true, amount: true },
        }),
        tx.comodatoPriceVersion.aggregate({ _max: { version: true } }),
      ]);

      const dateError = validateComodatoEffectiveDate(input.effectiveFrom, currentVersion);
      if (dateError !== null) {
        throw new ValidationError(dateError, { effectiveFrom: [dateError] });
      }

      const currentByProduct = buildCurrentMapFromLicensePrices(openPrices);
      const activeIds = new Set(products.map((prod) => prod.id));
      const validEntries = input.entries.filter((entry) => activeIds.has(entry.productId));
      if (!hasComodatoPriceChanges(currentByProduct, validEntries)) {
        throw new ValidationError('Nenhuma alteração de valor de comodato foi identificada.');
      }

      const nextVersion = (maxVersionAgg._max.version ?? 0) + 1;
      if (currentVersion !== null) {
        await tx.comodatoPriceVersion.update({
          where: { id: currentVersion.id },
          data: { validTo: input.effectiveFrom, updatedBy: session.userId },
        });
      }

      const snapshot = buildMergedSnapshot(products.map((prod) => prod.id), currentByProduct, validEntries);
      const created = await tx.comodatoPriceVersion.create({
        data: {
          version: nextVersion,
          effectiveFrom: input.effectiveFrom,
          notes: input.notes ?? null,
          createdBy: session.userId,
          updatedBy: session.userId,
          entries: { create: snapshot },
        },
      });

      const changedCount = await syncSnapshotToLicensePrices(tx, snapshot, input.effectiveFrom);
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'PUBLISH_COMODATO_PRICE_VERSION',
        entityType: 'ComodatoPriceVersion',
        entityId: created.id,
        before: currentVersion ? { version: currentVersion.version, effectiveFrom: currentVersion.effectiveFrom } : null,
        after: { version: created.version, effectiveFrom: created.effectiveFrom, changedCount },
      });

      return { id: created.id, version: created.version, effectiveFrom: created.effectiveFrom, changedCount };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError('Conflito de concorrência ao publicar versão de comodato. Tente novamente.');
    }
    throw error;
  }
}
