import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { claimAsaasEvent } from './asaas-event-claim';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  updateMany: vi.fn(),
}));

const tx = {
  asaasEvent: { create: mocks.create, updateMany: mocks.updateMany },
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
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: 'evt-row-1', OR: [{ outcome: null }, { outcome: 'ERROR' }] },
      data: { outcome: 'PROCESSING', processedAt: null, payloadHash: 'hash-1' },
    });
    expect(mocks.create).not.toHaveBeenCalled();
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

  it('cria novo registro quando não existe evento prévio', async () => {
    mocks.create.mockResolvedValue({ id: 'evt-new' });
    const row = await claimAsaasEvent(tx, {
      eventId: 'evt-2',
      eventType: 'PAYMENT_RECEIVED',
      payloadHash: 'hash-2',
      organizationId: 'org-1',
      environment: 'PRODUCTION',
    });
    expect(row).toEqual({ id: 'evt-new' });
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        eventId: 'evt-2',
        type: 'PAYMENT_RECEIVED',
        payloadHash: 'hash-2',
        organizationId: 'org-1',
        environment: 'PRODUCTION',
      },
    });
  });

  it('retorna null quando create colide com P2002 (corrida concorrente)', async () => {
    mocks.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.16.0',
      }),
    );
    const row = await claimAsaasEvent(tx, {
      eventId: 'evt-dup',
      eventType: 'PAYMENT_RECEIVED',
      payloadHash: 'hash-3',
    });
    expect(row).toBeNull();
  });
});
