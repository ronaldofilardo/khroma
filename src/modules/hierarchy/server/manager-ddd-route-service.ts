import { ConflictError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';

/** Extrai DDDs únicos válidos (2 dígitos) de uma string separada por espaço, vírgula ou `;`. */
export function parseValidDdds(assignedDdds: string): string[] {
  const unique = new Set<string>();
  for (const rawDdd of assignedDdds.split(/[\s,;]+/)) {
    const dddDigits = rawDdd.replace(/\D/g, '');
    if (dddDigits.length === 2) unique.add(dddDigits);
  }
  return [...unique].sort();
}

/**
 * Sincroniza as rotas DDD de responsabilidade do Gestor.
 * Impede sobrescrita silenciosa de DDDs pertencentes a outra organização ativa.
 */
export async function upsertManagerDddRoutes(
  tx: TenantTransaction,
  responsibleOrgId: string,
  region: string,
  assignedDdds: string,
  options?: { readonly allowReassign?: boolean },
): Promise<void> {
  const ddds = parseValidDdds(assignedDdds);
  if (ddds.length === 0) return;

  if (!options?.allowReassign) {
    const conflicting = await tx.dddRoute.findMany({
      where: {
        ddd: { in: ddds },
        active: true,
        responsibleOrgId: { not: responsibleOrgId },
      },
      select: { ddd: true },
    });
    if (conflicting.length > 0) {
      const list = conflicting.map((row) => row.ddd).join(', ');
      throw new ConflictError(`DDD(s) já atribuído(s) a outro parceiro: ${list}.`);
    }
  }

  for (const dddDigits of ddds) {
    await tx.dddRoute.upsert({
      where: { ddd: dddDigits },
      create: {
        ddd: dddDigits,
        regionName: region,
        responsibleType: 'GESTOR',
        responsibleOrgId,
        active: true,
      },
      update: {
        regionName: region,
        responsibleType: 'GESTOR',
        responsibleOrgId,
        active: true,
      },
    });
  }
}
