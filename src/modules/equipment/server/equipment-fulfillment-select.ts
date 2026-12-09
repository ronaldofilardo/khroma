export const LATEST_FULFILLMENT_INCLUDE = {
  orderBy: { dispatchedAt: 'desc' as const },
  take: 1,
  select: {
    dispatchedAt: true,
    request: {
      select: {
        id: true,
        requestCode: true,
        originRequest: { select: { id: true, requestCode: true } },
      },
    },
  },
};
