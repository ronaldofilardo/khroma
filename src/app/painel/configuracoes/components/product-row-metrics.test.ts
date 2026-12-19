import { describe, expect, it } from 'vitest';
import type { ParticipationDto, PriceDto } from '@/app/painel/configuracoes/dto';
import { computeProductRowMetrics } from './product-row-metrics';

const basePrice = (productId: string, amount: number): PriceDto => ({
  id: `price-${productId}`,
  productId,
  productLabel: productId,
  termMonths: 24,
  amount,
  validFrom: '2026-12-10T00:00:00.000Z',
  validTo: null,
  vigent: true,
});

const rule = (
  id: string,
  productId: string,
  actor: string,
  role: string,
  shareAmount: number,
): ParticipationDto => ({
  id,
  productId,
  productLabel: productId,
  actor,
  role,
  sharePercent: 0,
  shareAmount,
  status: 'APROVADA',
  validFrom: '2026-12-10T00:00:00.000Z',
  validTo: null,
  usable: true,
});

describe('computeProductRowMetrics', () => {
  it('separa repasses de terceiros do saldo explícito de KHROMA (SUPORTE)', () => {
    const metrics = computeProductRowMetrics(
      'kms-0107',
      [basePrice('kms-0107', 139)],
      [],
      [
        rule('r1', 'kms-0107', 'FORNECEDOR', 'XEQMATE', 55),
        rule('r2', 'kms-0107', 'GESTOR', 'GESTOR', 13.9),
        rule('r3', 'kms-0107', 'SUPORTE', 'KHROMA', 56.2),
      ],
    );

    expect(metrics.totalRepasses).toBeCloseTo(68.9, 2);
    expect(metrics.saldoKhroma).toBeCloseTo(56.2, 2);
  });

  it('calcula saldo residual quando não há regra explícita de SUPORTE', () => {
    const metrics = computeProductRowMetrics(
      'kme-0202',
      [basePrice('kme-0202', 75)],
      [],
      [
        rule('r4', 'kme-0202', 'FORNECEDOR', 'SIERRA', 67.5),
        rule('r5', 'kme-0202', 'GESTOR', 'GESTOR', 7.5),
      ],
    );

    expect(metrics.totalRepasses).toBeCloseTo(75, 2);
    expect(metrics.saldoKhroma).toBeCloseTo(0, 2);
  });
});
