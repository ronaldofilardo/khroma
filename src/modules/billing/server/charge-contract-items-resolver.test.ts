import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';

beforeEach(() => {
  harness.tx = harness.createTx();
});

describe('charge-contract-items-resolver', () => {
  it('resolve IDs explícitos de linhas agregadas via contractItemLinks', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([
      {
        contractItemId: null,
        contractItemLinks: [{ contractItemId: 'ci-1' }, { contractItemId: 'ci-2' }],
      },
    ]);

    const ids = await resolveBilledContractItemIds(
      harness.tx as unknown as TenantTransaction,
      'charge-1',
    );

    expect(ids).toEqual(['ci-1', 'ci-2']);
  });

  it('mantém fallback legado para contractItemId direto e remove duplicatas', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([
      { contractItemId: 'ci-legacy', contractItemLinks: [] },
      { contractItemId: 'ci-legacy' },
    ]);

    const ids = await resolveBilledContractItemIds(
      harness.tx as unknown as TenantTransaction,
      'charge-2',
    );

    expect(ids).toEqual(['ci-legacy']);
  });
});
