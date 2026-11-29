import { randomUUID } from 'node:crypto';
import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Gera o código único do produto de terceiros enviado para homologação:
 * sugestão do integrador sanitizada (ou prefixo EXT- aleatório), com sufixo
 * de colisão quando o código sugerido já existe no catálogo.
 */
export async function buildHomologationProductCode(
  tx: TenantTransaction,
  manufacturer: string,
  suggestedCode: string | null | undefined,
): Promise<string> {
  const rawSuggested =
    suggestedCode?.trim() ||
    `EXT-${manufacturer.slice(0, 4)}-${randomUUID().slice(0, 4)}`;
  const sanitizedCode = rawSuggested.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);

  const existing = await tx.product.findUnique({
    where: { code: sanitizedCode },
    select: { id: true },
  });
  if (existing === null) {
    return sanitizedCode;
  }
  return `${sanitizedCode.slice(0, 30)}-${randomUUID().slice(0, 4)}`.toUpperCase();
}
