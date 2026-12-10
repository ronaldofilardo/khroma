import { describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { applyMarginPriceOverride } from './margin-price-override';

describe('applyMarginPriceOverride', () => {
  it('substitui apenas os produtos com margem ATIVA e preserva os demais', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { productId: 'prod-1', finalClientAmount: new Decimal('472.50') },
    ]);
    const tx = { integratorMarginConfig: { findMany } } as unknown as TenantTransaction;

    const override = await applyMarginPriceOverride(
      tx,
      'org-int-1',
      'acc-1',
      [150, 99],
      ['prod-1', 'prod-2'],
    );

    expect(findMany).toHaveBeenCalledWith({
      where: {
        organizationId: 'org-int-1',
        consumerAccountId: 'acc-1',
        status: 'ATIVO',
        deletedAt: null,
      },
      select: { productId: true, finalClientAmount: true },
    });
    expect(override.prices).toEqual([472.5, 99]);
    expect(override.appliedProductIds).toEqual(['prod-1']);
  });

  it('mantém preços originais quando não há margem ATIVA cadastrada', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const tx = { integratorMarginConfig: { findMany } } as unknown as TenantTransaction;

    const override = await applyMarginPriceOverride(
      tx,
      'org-int-1',
      'acc-1',
      [150, 99],
      ['prod-1', 'prod-2'],
    );

    expect(override.prices).toEqual([150, 99]);
    expect(override.appliedProductIds).toEqual([]);
  });
});
