import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Adquire lock exclusivo na linha de `charges` durante mutações da 1ª licença
 * (envio de boleto, relato do integrador e confirmação pelo SUPORTE).
 */
export async function lockChargeForUpdate(
  tx: TenantTransaction,
  chargeId: string,
): Promise<void> {
  if (typeof tx.$queryRaw !== 'function') return;
  await tx.$queryRaw`
    SELECT "id" FROM "charges"
    WHERE "id" = ${chargeId}::uuid
    FOR UPDATE
  `;
}
