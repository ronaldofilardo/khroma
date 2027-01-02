import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { claimAsaasEvent } from './asaas-event-claim';

const mocks = vi.hoisted(() => ({
  createMany: vi.fn(),
  findUnique: vi.fn(),
  updateMany: vi.fn(),
}));

const tx = {
  asaasEvent: { createMany: mocks.createMany, findUnique: mocks.findUnique, updateMany: mocks.updateMany },
} as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('claimAsaasEvent', () => {
  it('re-reclama evento existente em ERROR ou null via updateMany', async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });
    const row = await claimAsaasEvent(tx, {
      existingId: 'evt-row-1',
      eventId: 'evt-1',
      eventType: 'PAYMENT_RECEIVED',
      payloadHash: 'hash-1',
    });
    expect(row).toEqual({ id: 'evt-row-1' });
    expect(mocks.createMany).not.toHaveBeenCalled();
  });

  it('retorna null quando outro worker já reclamou o evento ERROR', async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    const row = await claimAsaasEvent(tx, {
      existingId: 'evt-row-1',
      eventId: 'evt-1',
      eventType: 'PAYMENT_RECEIVED',
      payloadHash: 'hash-1',
    });
    expect(row).toBeNull();
  });

  it('cria novo registro via createMany skipDuplicates sem abortar tx PG', async () => {
    mocks.createMany.mockResolvedValue({ count: 1 });
    mocks.findUnique.mockResolvedValue({ id: 'evt-new', outcome: 'PROCESSING' });
    const row = await claimAsaasEvent(tx, {
      eventId: 'evt-2',
      eventType: 'PAYMENT_RECEIVED',
      payloadHash: 'hash-2',
      organizationId: 'org-1',
      environment: 'PRODUCTION',
    });
    expect(row).toEqual({ id: 'evt-new' });
    expect(mocks.createMany).toHaveBeenCalledWith({
      data: [{
        eventId: 'evt-2', type: 'PAYMENT_RECEIVED', payloadHash: 'hash-2',
        organizationId: 'org-1', environment: 'PRODUCTION',
      }],
      skipDuplicates: true,
    });
  });

  it('re-reclama quando createMany retorna count 0 e evento concorrente ficou em ERROR', async () => {
    mocks.createMany.mockResolvedValue({ count: 0 });
    mocks.findUnique.mockResolvedValue({ id: 'evt-err', outcome: 'ERROR' });
    mocks.updateMany.mockResolvedValue({ count: 1 });
    const row = await claimAsaasEvent(tx, {
      eventId: 'evt-dup-err', eventType: 'PAYMENT_RECEIVED', payloadHash: 'hash-3',
    });
    expect(row).toEqual({ id: 'evt-err' });
  });

  it('retorna null quando createMany retorna count 0 e evento já está PROCESSED', async () => {
    mocks.createMany.mockResolvedValue({ count: 0 });
    mocks.findUnique.mockResolvedValue({ id: 'evt-done', outcome: 'PROCESSED' });
    const row = await claimAsaasEvent(tx, {
      eventId: 'evt-dup', eventType: 'PAYMENT_RECEIVED', payloadHash: 'hash-3',
    });
    expect(row).toBeNull();
  });
});
