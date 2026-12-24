import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({ isUniqueConstraintError: vi.fn() }));
vi.mock('@/server/persistence-errors', () => ({ isUniqueConstraintError: mocks.isUniqueConstraintError }));

import { recordActivationFeeIfAsaas } from './activation-fee-ledger';

const charge = { id: 'chg-1', organizationId: 'org-1', channel: 'ASAAS' };

describe('recordActivationFeeIfAsaas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isUniqueConstraintError.mockReturnValue(false);
  });

  it('retorna false quando canal não é ASAAS ou tx não tem chargeItem', async () => {
    expect(await recordActivationFeeIfAsaas({} as TenantTransaction, { ...charge, channel: 'INTERNO' })).toBe(false);
    expect(await recordActivationFeeIfAsaas({} as TenantTransaction, charge)).toBe(false);
  });

  it('retorna false quando não há item FEE ou já existe entrada de taxa', async () => {
    const noFeeTx = { chargeItem: { findFirst: vi.fn().mockResolvedValue(null) } } as unknown as TenantTransaction;
    expect(await recordActivationFeeIfAsaas(noFeeTx, charge)).toBe(false);

    const existingTx = {
      chargeItem: { findFirst: vi.fn().mockResolvedValue({ id: 'fee-1' }) },
      operationalFeeEntry: { findFirst: vi.fn().mockResolvedValue({ id: 'entry-1' }) },
    } as unknown as TenantTransaction;
    expect(await recordActivationFeeIfAsaas(existingTx, charge)).toBe(false);
  });

  it('registra taxa operacional quando inexistente e ignora conflito de unicidade', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'entry-new' });
    const tx = {
      chargeItem: { findFirst: vi.fn().mockResolvedValue({ id: 'fee-1' }) },
      operationalFeeEntry: { findFirst: vi.fn().mockResolvedValue(null), create },
    } as unknown as TenantTransaction;
    expect(await recordActivationFeeIfAsaas(tx, charge)).toBe(true);
    expect(create).toHaveBeenCalledTimes(1);

    mocks.isUniqueConstraintError.mockReturnValueOnce(true);
    create.mockRejectedValueOnce(new Error('dup'));
    expect(await recordActivationFeeIfAsaas(tx, charge)).toBe(false);

    create.mockRejectedValueOnce(new Error('boom'));
    await expect(recordActivationFeeIfAsaas(tx, charge)).rejects.toThrow('boom');
  });
});
