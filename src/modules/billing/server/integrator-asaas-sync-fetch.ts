import { ASAAS_SYNC_STATUSES } from '@/modules/billing/domain/asaas-status-rules';
import { listPaymentsPage, type AsaasPaymentRecord } from './integrator-asaas-payment-client';
import type { AsaasEnvironment } from './integrator-asaas-http';

export type RemotePaymentsFetchResult = {
  readonly rows: AsaasPaymentRecord[];
  readonly partial: boolean;
};

/**
 * Busca paginada por status no Asaas respeitando orçamento de tempo (`budgetMs`).
 * Sinaliza `partial: true` se o orçamento estourar antes de percorrer todos os status/páginas.
 */
export async function fetchRemotePayments(
  environment: AsaasEnvironment,
  apiKey: string,
  startedAt: number,
  budgetMs: number,
): Promise<RemotePaymentsFetchResult> {
  const rows: AsaasPaymentRecord[] = [];
  let partial = false;

  for (const status of ASAAS_SYNC_STATUSES) {
    if (Date.now() - startedAt >= budgetMs) {
      partial = true;
      break;
    }
    let offset = 0;
    while (true) {
      if (Date.now() - startedAt >= budgetMs) {
        partial = true;
        break;
      }
      const page = await listPaymentsPage(environment, apiKey, { offset, limit: 100, status });
      const pageRows = Array.isArray(page.data) ? page.data : [];
      rows.push(...pageRows);
      if (!page.hasMore || pageRows.length < 100) break;
      offset += 100;
    }
    if (partial) break;
  }

  return { rows, partial };
}
