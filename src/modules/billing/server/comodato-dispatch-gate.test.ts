import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import { assertComodatoFirstInstallmentPaid } from './comodato-dispatch-gate';

const NOW = new Date('2026-04-10T12:00:00Z');

function mockTx(charge: unknown): Prisma.TransactionClient {
  return {
    comodatoCharge: { findFirst: vi.fn().mockResolvedValue(charge) },
  } as unknown as Prisma.TransactionClient;
}

describe('assertComodatoFirstInstallmentPaid', () => {
  it('libera reposição própria de estoque do Gestor Distribuidor sem comodato', async () => {
    const tx = mockTx(null);
    await expect(
      assertComodatoFirstInstallmentPaid(tx, { requestId: 'req-1', originRequestId: null, toDistributor: true }),
    ).resolves.toBeUndefined();
  });

  it('bloqueia despacho avulso do Gestor para Integrador', async () => {
    const tx = mockTx(null);
    await expect(
      assertComodatoFirstInstallmentPaid(tx, { requestId: null, toDistributor: false, requireRequest: true }),
    ).rejects.toThrow('Despacho avulso bloqueado');
  });

  it('bloqueia despacho quando boleto não enviado ou pagamento não confirmado', async () => {
    await expect(
      assertComodatoFirstInstallmentPaid(mockTx(null), { requestId: 'req-1', toDistributor: false }),
    ).rejects.toThrow('ainda não foi emitido');

    await expect(
      assertComodatoFirstInstallmentPaid(
        mockTx({ id: 'c1', installments: [{ status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null }] }),
        { requestId: 'req-1', toDistributor: false },
      ),
    ).rejects.toThrow('ainda não foi enviado');

    await expect(
      assertComodatoFirstInstallmentPaid(
        mockTx({ id: 'c1', installments: [{ status: 'EMITIDA', boletoSentAt: NOW, integratorReportedPaidAt: NOW }] }),
        { requestId: 'req-1', toDistributor: false },
      ),
    ).rejects.toThrow('aguardando o SUPORTE confirmar');
  });

  it('libera despacho quando 1ª parcela do comodato está PAGA (direto ou escalado)', async () => {
    const tx = mockTx({ id: 'c1', installments: [{ status: 'PAGA', boletoSentAt: NOW, integratorReportedPaidAt: NOW }] });
    await expect(
      assertComodatoFirstInstallmentPaid(tx, { requestId: 'req-esc', originRequestId: 'req-orig', toDistributor: true }),
    ).resolves.toBeUndefined();
  });
});
