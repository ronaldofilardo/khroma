import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import {
  buildSupplierPurchaseOrderCsv,
  type SupplierExportDocument,
} from '../domain/purchase-order-export-rules';
import { queryPurchaseOrderForSupplierExportTx } from './purchase-order-repository';

export type SupplierExportPayload = {
  readonly fileName: string;
  readonly csvContent: string;
  readonly document: SupplierExportDocument;
};

/**
 * Exporta o pedido ao fornecedor com sigilo absoluto: apenas código do produto, nome e quantidade.
 * Nenhuma reserva, gestor, integrador, cliente final ou requestCode é consultado ou devolvido.
 */
export async function exportPurchaseOrderForSupplier(
  session: Session,
  purchaseOrderId: string,
): Promise<SupplierExportPayload> {
  assertAuthorized(session, 'equipment:purchase-order:manage');

  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const document = await queryPurchaseOrderForSupplierExportTx(tx, purchaseOrderId);
    if (!document) throw new NotFoundError('Pedido ao fornecedor não encontrado.');

    return {
      fileName: `${document.code}.csv`,
      csvContent: buildSupplierPurchaseOrderCsv(document),
      document,
    };
  });
}
