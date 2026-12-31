const LICENSE_ORDER = { orderBy: { validFrom: 'desc' as const } } as const;

export const ITEM_PRODUCT_SELECT = {
  id: true,
  code: true,
  name: true,
  isHardware: true,
  hasComodato: true,
  comodatoMonths: true,
  equipmentPrice: true,
  active: true,
  licensePrices: LICENSE_ORDER,
} as const;

export const CATALOG_PRODUCT_SELECT = {
  id: true,
  code: true,
  name: true,
  description: true,
  isHardware: true,
  hasComodato: true,
  licensePrices: LICENSE_ORDER,
  hardwareServiceLinks: {
    select: {
      kind: true,
      service: {
        select: { id: true, code: true, name: true, active: true, licensePrices: LICENSE_ORDER },
      },
    },
  },
} as const;

export const CHARGE_SELECT = {
  id: true,
  consumerAccountId: true,
  channel: true,
  status: true,
  split: true,
  dueDate: true,
  totalAmount: true,
  boletoReference: true,
  asaasChargeId: true,
  asaasInvoiceUrl: true,
  confirmedBy: true,
  boletoSentAt: true,
  integratorReportedPaidAt: true,
  items: {
    where: { type: 'COMODATO' as const, deletedAt: null },
    select: { id: true },
  },
} as const;

export const REQUEST_SELECT = {
  id: true,
  requestCode: true,
  contractItemId: true,
  consumerAccountId: true,
  productId: true,
  quantity: true,
  status: true,
  createdAt: true,
} as const;
