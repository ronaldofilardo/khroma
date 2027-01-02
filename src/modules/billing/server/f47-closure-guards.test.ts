import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { fromCents, toCents } from '@/modules/billing/domain/decimal-rules';
import { closesWithBase, computeDistribution } from '@/modules/distribution/domain/distribution-computation';
import { findIdempotentCheckinResult } from '@/modules/locations/server/location-checkin-idempotency';
import { applyGlobalOverdue } from './asaas-overdue-service';

function makeOverdueTx(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    charge: { findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn() },
    closingReport: { findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn() },
    closingComplementCharge: { findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn() },
    comodatoInstallment: { findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn() },
    auditLog: { create: vi.fn().mockResolvedValue({ id: 'aud-1' }) },
    ...overrides,
  } as unknown as TenantTransaction;
}

describe('f47 closure guards', () => {
  it('applyGlobalOverdue marca ClosingComplementCharge como VENCIDO', async () => {
    const compUpdate = vi.fn().mockResolvedValue({ count: 1 });
    const tx = makeOverdueTx({
      closingComplementCharge: {
        findUnique: vi.fn().mockResolvedValue({ id: 'c-1', organizationId: 'org-1', status: 'AGUARDANDO_PAGAMENTO' }),
        updateMany: compUpdate,
      },
    });
    const out = await applyGlobalOverdue(tx, 'pay_comp_1');
    expect(out).toBe('PROCESSED');
    expect(compUpdate).toHaveBeenCalledWith({
      where: { id: 'c-1', organizationId: 'org-1', status: 'AGUARDANDO_PAGAMENTO' },
      data: { status: 'VENCIDO' },
    });
  });

  it('applyGlobalOverdue marca ComodatoInstallment como VENCIDA', async () => {
    const instUpdate = vi.fn().mockResolvedValue({ count: 1 });
    const tx = makeOverdueTx({
      comodatoInstallment: {
        findUnique: vi.fn().mockResolvedValue({ id: 'i-1', organizationId: 'org-1', status: 'EMITIDA' }),
        updateMany: instUpdate,
      },
    });
    const out = await applyGlobalOverdue(tx, 'pay_inst_1');
    expect(out).toBe('PROCESSED');
    expect(instUpdate).toHaveBeenCalledWith({
      where: { id: 'i-1', organizationId: 'org-1', status: 'EMITIDA' },
      data: { status: 'VENCIDA' },
    });
  });

  it('converte centavos inteiros half-up e fecha distribuição exatamente ao centavo', () => {
    expect(toCents(19.995)).toBe(2000);
    expect(fromCents(toCents(0.1) + toCents(0.2))).toBe(0.3);
    const result = computeDistribution({
      period: '2026-11',
      rules: [
        { actor: 'SUPORTE', role: 'KHROMA', sharePercent: 100 },
        { actor: 'FORNECEDOR', role: 'XEQ', sharePercent: 0, shareAmount: 10.1 },
      ],
      contributions: [
        { reportId: 'rep-1', organizationId: 'o-1', managerId: null, managerName: null, licenseCount: 1, amount: 0.1 },
        { reportId: 'rep-2', organizationId: 'o-2', managerId: null, managerName: null, licenseCount: 1, amount: 30.2 },
      ],
    });
    expect('ok' in result).toBe(false);
    expect(closesWithBase(result as Parameters<typeof closesWithBase>[0])).toBe(true);
  });

  it('findIdempotentCheckinResult retorna check-in existente pelo clientEventId', async () => {
    const tx = {
      locationCheckin: {
        findFirst: vi.fn().mockResolvedValue({ id: 'chk-1', outcome: 'VALID', distanceMeters: 4.2 }),
      },
    } as unknown as TenantTransaction;
    const found = await findIdempotentCheckinResult(tx, 'org-1', 'queue-123');
    expect(found).toMatchObject({ checkinId: 'chk-1', outcome: 'VALID', distanceMeters: 4.2, gpsAnchorPending: false });
  });
});
