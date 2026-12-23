import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

const SUPORTE_DISPATCH_INCLUDE = {
  product: { select: { id: true, code: true, name: true } },
  consumerAccount: { select: { id: true, name: true } },
  contractItem: { select: { id: true, equipmentKitId: true, equipmentKit: { select: { name: true } } } },
  kitCameraProduct: { select: { id: true, code: true, name: true } },
  requesterOrg: { select: { id: true, name: true, isDistributor: true } },
  originRequest: { select: { id: true, requestCode: true, isKit: true, consumerAccount: { select: { name: true } }, requesterOrg: { select: { id: true, name: true } } } },
  escalatedRequests: { select: { id: true, requestCode: true, status: true }, orderBy: { createdAt: 'desc' as const } },
  fulfillments: {
    select: {
      inventory: {
        select: {
          serialNumber: true,
          status: true,
          batch: { select: { code: true, supplierInvoiceNumber: true } },
        },
      },
    },
  },
  movements: {
    where: { dispatchDocumentId: { not: null } },
    orderBy: { occurredAt: 'desc' as const },
    select: { dispatchDocument: { select: { documentNumber: true } } },
  },
  _count: { select: { fulfillments: true } },
};

export type DispatchPagination = {
  readonly page?: number;
  readonly pageSize?: number;
};

export async function querySuporteDispatchRequestsTx(
  tx: TenantTransaction,
  pagination?: DispatchPagination,
) {
  const pageSize = Math.min(Math.max(pagination?.pageSize ?? 50, 1), 100);
  const page = Math.max(pagination?.page ?? 1, 1);
  const [pendingRequests, historyRequests] = await Promise.all([
    tx.equipmentRequest.findMany({
      where: { destination: 'SUPORTE_CENTRAL', status: 'PENDENTE', deletedAt: null },
      orderBy: { createdAt: 'asc' },
      take: 500,
      include: SUPORTE_DISPATCH_INCLUDE,
    }),
    tx.equipmentRequest.findMany({
      where: { destination: 'SUPORTE_CENTRAL', status: { not: 'PENDENTE' }, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: SUPORTE_DISPATCH_INCLUDE,
    }),
  ]);
  const requests = [...pendingRequests, ...historyRequests];

  const lookupIds = [...new Set(requests.flatMap((req) => (req.originRequestId ? [req.id, req.originRequestId] : [req.id])))];
  const charges = lookupIds.length
    ? await tx.comodatoCharge.findMany({
        where: { equipmentRequestId: { in: lookupIds }, deletedAt: null },
        select: { equipmentRequestId: true, status: true, totalAmount: true, installmentsCount: true },
      })
    : [];

  const chargeMap = new Map(
    charges
      .filter((charge): charge is typeof charge & { equipmentRequestId: string } => Boolean(charge.equipmentRequestId))
      .map((charge) => [
        charge.equipmentRequestId,
        { status: charge.status, totalAmount: Number(charge.totalAmount), installmentsCount: charge.installmentsCount },
      ]),
  );

  return requests.map(({ movements, ...req }) => {
    const dispatchInvoiceNumbers = [
      ...new Set(movements.map((mv) => mv.dispatchDocument?.documentNumber).filter((num): num is string => Boolean(num))),
    ];
    const comodatoChargeSummary = chargeMap.get(req.id) ?? (req.originRequestId ? chargeMap.get(req.originRequestId) : undefined) ?? null;
    return { ...req, dispatchInvoiceNumbers, comodatoChargeSummary };
  });
}

export async function listSuporteDispatchRequests(session: Session) {
  assertAuthorized(session, 'equipment:stock-read');
  return executeTenantTransaction(session, 'equipment:stock-read', (tx) =>
    querySuporteDispatchRequestsTx(tx),
  );
}
