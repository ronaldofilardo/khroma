import { describe, expect, it } from 'vitest';
import type { Session } from '@/server/session';
import { toScopedComodatoRowDto } from './comodato-admin-mapper';

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

const BASE_ROW = {
  id: 'cmd-1', equipmentRequestId: 'req-1', activationChargeId: null,
  organizationId: 'int-1', consumerAccountId: 'ca-1', managerId: 'mgr-1',
  productId: 'p-1', quantity: 2, totalAmount: '200.00', installmentsCount: 2, status: 'EM_ABERTO',
  product: { code: 'CAM', name: 'Câmera' },
  inventoryLinks: [
    { status: 'ACTIVE', inventory: { serialNumber: 'SN-1' } },
    { status: 'RELEASED', inventory: { serialNumber: 'SN-2' } },
  ],
  installments: [
    {
      id: 'i-1', installmentNumber: 1, totalInstallments: 2, status: 'PAGA', amount: '100',
      dueDate: new Date('2026-12-01T00:00:00Z'), boletoSentAt: new Date('2026-11-20T00:00:00Z'),
      boletoReference: 'REF-1', integratorReportedPaidAt: new Date('2026-11-25T00:00:00Z'),
      paidAt: new Date('2026-11-26T00:00:00Z'),
    },
    {
      id: 'i-2', installmentNumber: 2, totalInstallments: 2, status: 'EM_ABERTO', amount: '100',
      dueDate: new Date('2027-01-01T00:00:00Z'), boletoSentAt: null,
      boletoReference: null, integratorReportedPaidAt: null, paidAt: null,
    },
  ],
};

describe('toScopedComodatoRowDto', () => {
  it('mapeia linha completa com seriais ativos, parcelas e nomes de mapa', () => {
    const dto = toScopedComodatoRowDto(
      BASE_ROW, SUPORTE,
      new Map([['int-1', 'Integrador A']]),
      new Map([['req-1', 'REQ-1']]),
    );
    expect(dto.requestCode).toBe('REQ-1');
    expect(dto.integratorName).toBe('Integrador A');
    expect(dto.paidInstallmentsCount).toBe(1);
    expect(dto.linkedSerials).toEqual([{ serialNumber: 'SN-1', linkStatus: 'ACTIVE' }]);
    expect(dto.activeInstallment?.id).toBe('i-2');
  });

  it('usa fallbacks quando vínculos e datas são ausentes e marca unificação com ativação', () => {
    const dto = toScopedComodatoRowDto(
      { ...BASE_ROW, equipmentRequestId: null, activationChargeId: 'act-1', consumerAccountId: null, inventoryLinks: undefined, installments: [BASE_ROW.installments[0]!] },
      { ...SUPORTE, role: 'INTEGRADOR', scope: 'INTEGRADOR' },
      new Map(),
      new Map(),
    );
    expect(dto.requestCode).toBeNull();
    expect(dto.integratorName).toBe('Integrador');
    expect(dto.installments[0]?.isUnifiedWithActivation).toBe(true);
    expect(dto.installments[0]?.canConfirmPayment).toBe(false);
  });
});
