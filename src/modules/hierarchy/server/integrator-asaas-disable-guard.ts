import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/**
 * Impede desabilitar o uso do Asaas (`DIRETO` -> `VIA_INTEGRADOR`) enquanto houver
 * cobranças `INTEGRADOR_ASAAS` em aberto ou vencidas para o integrador.
 * Usa `public.list_gestor_charge_health` para funcionar mesmo sob FORCE RLS em `charges`.
 */
export async function assertNoOpenIntegratorAsaasCharges(
  tx: TenantTransaction,
  session: Session,
  organizationId: string,
): Promise<void> {
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas Gestor ou Suporte pode alterar a modalidade Asaas do integrador.');
  }

  const rows = await tx.$queryRaw<Array<{ readonly openCount: bigint | number }>>`
    SELECT COUNT(*)::int AS "openCount"
    FROM public.list_gestor_charge_health(ARRAY[${organizationId}]::uuid[])
    WHERE channel = 'INTEGRADOR_ASAAS'
      AND status IN ('EMITIDA', 'VENCIDA')
  `;

  if (Number(rows[0]?.openCount ?? 0) > 0) {
    throw new ConflictError(
      'Não é possível desativar o Asaas enquanto houver cobranças pendentes ou vencidas para este integrador.',
    );
  }
}
