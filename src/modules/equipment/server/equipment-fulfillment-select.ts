export const LATEST_FULFILLMENT_INCLUDE = {
  orderBy: { dispatchedAt: 'desc' as const },
  take: 1,
  select: {
    dispatchedAt: true,
    request: {
      select: {
        id: true,
        requestCode: true,
        consumerAccount: { select: { id: true, name: true } },
        originRequest: { select: { id: true, requestCode: true } },
      },
    },
  },
};

export const LATEST_DISPATCH_MOVEMENT_INCLUDE = {
  where: { dispatchDocumentId: { not: null } },
  orderBy: { occurredAt: 'desc' as const },
  take: 1,
  select: {
    dispatchDocument: { select: { documentNumber: true } },
  },
};
