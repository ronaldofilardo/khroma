import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Sincroniza as rotas DDD de responsabilidade do Gestor: faz upsert de cada
 * DDD válido (2 dígitos) informado na string `assignedDdds` ("11, 12 13").
 */
export async function upsertManagerDddRoutes(
  tx: TenantTransaction,
  responsibleOrgId: string,
  region: string,
  assignedDdds: string,
): Promise<void> {
  const rawDdds = assignedDdds.split(/[\s,;]+/);
  for (const rawDdd of rawDdds) {
    const dddDigits = rawDdd.replace(/\D/g, '');
    if (dddDigits.length === 2) {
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
}
