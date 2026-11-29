import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { loadFaturableAccount } from '@/modules/billing/server/faturable';
import { emitConsumerCharge } from '@/modules/billing/server/consumer-charge-emission-service';

/**
 * Etapa 1 do fluxo manual da 1ª licença: quando o integrador liga um ativo
 * em conta que ainda não tem cobrança ativa, a 1ª cobrança nasce aqui como
 * *solicitação* — valor cheio e sem boleto. O vencimento só é definido na
 * Etapa 2, pelo SUPORTE (P4).
 *
 * Conta com cobrança em curso (inclusive já quitada) fica como está: a nova
 * licença entra no ciclo seguinte (P5). Devolve `null` quando não há o que
 * solicitar.
 */
export async function requestActivationCharge(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date,
) {
  const activeCharges = await tx.charge.count({
    where: { consumerAccountId, deletedAt: null, status: { not: 'CANCELADA' } },
  });
  if (typeof activeCharges === 'number' && activeCharges > 0) return null;

  const account = await loadFaturableAccount(tx, session.organizationId, consumerAccountId, now);
  const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  return emitConsumerCharge(tx, {
    session,
    account,
    period,
    sequence: 1,
    firstPaymentAt: null,
    now,
    source: 'SOLICITACAO_ATIVACAO',
  });
}
