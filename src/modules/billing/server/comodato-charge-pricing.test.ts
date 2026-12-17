import { describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import type { Prisma } from '@prisma/client';
import { resolveComodatoChargePricing } from './comodato-charge-pricing';

describe('resolveComodatoChargePricing', () => {
  it('calcula total e parcelas pelo contractTermMonths da conta e tabela do prazo', async () => {
    const tx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({ consumerAccount: { contractTermMonths: 36 } }),
      },
    } as unknown as Prisma.TransactionClient;

    const result = await resolveComodatoChargePricing(
      tx,
      {
        equipmentPrice: null,
        comodatoMonths: 24,
        licensePrices: [
          { termMonths: 36, amount: new Decimal('68.49'), validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
        ],
      },
      'req-1',
      new Date('2026-12-15T12:00:00.000Z'),
    );

    expect(result).toEqual({ unitPrice: 2465.64, installmentsCount: 36 });
  });

  it('usa fallback para equipmentPrice e comodatoMonths quando não há conta vinculada', async () => {
    const tx = {} as Prisma.TransactionClient;
    const result = await resolveComodatoChargePricing(
      tx,
      { equipmentPrice: new Decimal('1800.00'), comodatoMonths: 24 },
      null,
      new Date('2026-12-15T12:00:00.000Z'),
    );

    expect(result).toEqual({ unitPrice: 1800, installmentsCount: 24 });
  });

  it('usa fallback de licensePrices por comodatoMonths quando equipmentPrice e conta são nulos', async () => {
    const tx = {} as Prisma.TransactionClient;
    const result = await resolveComodatoChargePricing(
      tx,
      {
        equipmentPrice: null,
        comodatoMonths: 36,
        licensePrices: [
          { termMonths: 36, amount: new Decimal('68.49'), validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
        ],
      },
      null,
      new Date('2026-12-15T12:00:00.000Z'),
    );

    expect(result).toEqual({ unitPrice: 2465.64, installmentsCount: 36 });
  });
});
