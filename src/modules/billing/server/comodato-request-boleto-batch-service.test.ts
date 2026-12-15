import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { emitAndSendComodatoBoletoBatch } from './comodato-request-boleto-batch-service';

const mocks = vi.hoisted(() => ({
  emitSingle: vi.fn(),
  assertAuthorized: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({
  assertAuthorized: mocks.assertAuthorized,
}));

vi.mock('./comodato-request-boleto-service', () => ({
  emitAndSendComodatoBoletoForRequest: mocks.emitSingle,
}));

const suporteSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-1',
  organizationId: 'org-suporte',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  email: 'suporte@khroma.test',
  expiresAt: new Date('2026-12-31T23:59:59.000Z'),
};

const REQ_A = '11111111-1111-4111-8111-111111111111';
const REQ_B = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('comodato-request-boleto-batch-service', () => {
  it('ordena pedidos por requestId, envia boletos e consolida sucesso parcial', async () => {
    mocks.emitSingle
      .mockResolvedValueOnce({
        chargeId: 'chg-1',
        installmentId: 'inst-1',
        dueDate: new Date('2026-12-20T23:59:59.000Z'),
        reservedSerials: ['CAM-01'],
      })
      .mockRejectedValueOnce(new Error('Cadastre o preço do equipamento.'));

    const outcome = await emitAndSendComodatoBoletoBatch(suporteSession, {
      entries: [
        { requestId: REQ_B, serialNumbers: ['TOT-01'] },
        { requestId: REQ_A, serialNumbers: ['CAM-01'] },
      ],
      dueDate: '2026-12-20',
      reference: 'REM-01',
    });

    expect(mocks.assertAuthorized).toHaveBeenCalledWith(suporteSession, 'billing:comodato:send-boleto');
    expect(mocks.emitSingle).toHaveBeenNthCalledWith(1, suporteSession, {
      requestId: REQ_A,
      dueDate: '2026-12-20',
      reference: 'REM-01',
      serialNumbers: ['CAM-01'],
    });
    expect(outcome.succeeded).toHaveLength(1);
    expect(outcome.failed).toEqual([{ requestId: REQ_B, reason: 'Cadastre o preço do equipamento.' }]);
  });

  it('rejeita lote vazio na validação Zod antes de chamar o serviço unitário', async () => {
    await expect(
      emitAndSendComodatoBoletoBatch(suporteSession, { entries: [], dueDate: '2026-12-20' }),
    ).rejects.toThrow('Dados inválidos');
    expect(mocks.emitSingle).not.toHaveBeenCalled();
  });
});
