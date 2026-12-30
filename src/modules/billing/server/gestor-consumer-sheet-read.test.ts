import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { ForbiddenError, NotFoundError } from '@/server/errors';

const txMock = {
  organization: { findFirst: vi.fn() },
  consumerAccount: { findFirst: vi.fn() },
  $queryRaw: vi.fn(),
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { getGestorConsumerSheet } from './gestor-consumer-sheet-read';

const MGR_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_MGR = '99999999-9999-4999-8999-999999999999';
const INT_ID = '22222222-2222-4222-8222-222222222222';
const CON_ID = '33333333-3333-4333-8333-333333333333';
const NOW = new Date('2026-12-20T15:00:00Z');

const gestorSession: Session = {
  sessionId: 's1', userId: 'u1', organizationId: MGR_ID, role: 'GESTOR', scope: 'GESTOR',
  email: 'gestor@khroma.test', expiresAt: new Date(Date.now() + 60_000),
};
const coordSession: Session = { ...gestorSession, role: 'COORDENADOR', scope: scopeFromRole('COORDENADOR') };

describe('gestor-consumer-sheet-read', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.organization.findFirst.mockResolvedValue({ id: INT_ID, name: 'Alpha Tech', managerId: MGR_ID });
    txMock.consumerAccount.findFirst.mockResolvedValue({
      id: CON_ID,
      name: 'Condomínio Sol',
      document: '12345678901',
      phone: '11999999999',
      items: [],
    });
    txMock.$queryRaw.mockResolvedValue([
      {
        id: 'c1', organizationId: INT_ID, consumerAccountId: CON_ID, channel: 'INTEGRADOR_ASAAS',
        status: 'PAGA', period: '2026-12', dueDate: new Date('2026-12-10T12:00:00Z'),
        paidAt: new Date('2026-12-09T12:00:00Z'), installmentNumber: 4, totalInstallments: 24,
        installmentLabel: 'Alpha — Sol — 4/24', settlementSource: 'MANUAL',
        lastSyncedAt: NOW, createdAt: NOW,
      },
      {
        id: 'c-other', organizationId: INT_ID, consumerAccountId: 'other-consumer', channel: 'INTEGRADOR_ASAAS',
        status: 'VENCIDA', period: '2026-12', dueDate: new Date('2026-12-01T12:00:00Z'),
        paidAt: null, installmentNumber: 1, totalInstallments: 24,
        installmentLabel: 'Alpha — Outro — 1/24', settlementSource: null,
        lastSyncedAt: NOW, createdAt: NOW,
      },
    ]);
  });

  it('retorna ficha e histórico de parcelas do cliente sem valores monetários', async () => {
    const sheet = await getGestorConsumerSheet(gestorSession, INT_ID, CON_ID, NOW);

    expect(sheet.consumer.id).toBe(CON_ID);
    expect(sheet.consumer.ddd).toBe('11');
    expect(sheet.installments).toHaveLength(1);
    expect(sheet.installments[0]?.paymentOrigin).toBe('Baixa manual');
    expect(JSON.stringify(sheet)).not.toContain('totalAmount');
    expect(JSON.stringify(sheet)).not.toContain('latestChargeAmount');
  });

  it('bloqueia acesso anti-IDOR para integrador fora da carteira e cliente inexistente', async () => {
    txMock.organization.findFirst.mockResolvedValueOnce({ id: INT_ID, name: 'Beta', managerId: OTHER_MGR });
    await expect(getGestorConsumerSheet(gestorSession, INT_ID, CON_ID, NOW)).rejects.toThrow(ForbiddenError);

    txMock.consumerAccount.findFirst.mockResolvedValueOnce(null);
    await expect(getGestorConsumerSheet(gestorSession, INT_ID, CON_ID, NOW)).rejects.toThrow(NotFoundError);
  });

  it('bloqueia COORDENADOR com ForbiddenError', async () => {
    await expect(getGestorConsumerSheet(coordSession, INT_ID, CON_ID, NOW)).rejects.toThrow(ForbiddenError);
  });
});
