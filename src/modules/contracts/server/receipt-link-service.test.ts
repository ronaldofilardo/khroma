import { describe, expect, it, vi } from 'vitest';
import { detectReceiptLinks } from './receipt-link-read';
import { applyReceiptLinks } from './receipt-link-apply-service';
import type { Session } from '@/server/session';

function buildIntegratorSession(): Session {
  return {
    sessionId: 'sess-integ',
    userId: 'user-integ',
    organizationId: 'org-integ-1',
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrator@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

function buildCandidateTx() {
  return {
    equipmentInventory: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'inv-1', serialNumber: 'SN-1', productId: 'prod-1' },
      ]),
      findUnique: vi.fn().mockResolvedValue(null),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    equipmentRequestFulfillment: {
      findMany: vi.fn().mockResolvedValue([
        { inventoryId: 'inv-1', request: { contractItemId: 'asset-1', consumerAccountId: 'consumer-1' } },
      ]),
    },
    contractItem: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'asset-1',
          description: 'Câmera portaria',
          consumerAccountId: 'consumer-1',
          productId: 'prod-1',
          product: { code: 'KME-0205', name: 'Câmera IP' },
          consumerAccount: { id: 'consumer-1', name: 'Cliente A' },
        },
      ]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe('receipt links', () => {
  it('detecta vínculo entre serial recebido e ativo que aguardava remessa', async () => {
    currentMockTx = buildCandidateTx();

    const links = await detectReceiptLinks(buildIntegratorSession(), ['SN-1']);

    expect(links).toEqual([
      {
        serialNumber: 'SN-1',
        itemId: 'asset-1',
        itemDescription: 'Câmera portaria',
        productLabel: 'KME-0205 — Câmera IP',
        accountId: 'consumer-1',
        accountName: 'Cliente A',
      },
    ]);
  });

  it('aplica o vínculo com baixa no estoque', async () => {
    currentMockTx = buildCandidateTx();

    const result = await applyReceiptLinks(buildIntegratorSession(), ['SN-1']);

    expect(result).toEqual({ linked: 1, skipped: 0 });
    expect((currentMockTx as ReturnType<typeof buildCandidateTx>).contractItem.updateMany).toHaveBeenCalledWith({
      where: { id: 'asset-1', serialNumber: null },
      data: { serialNumber: 'SN-1' },
    });
    expect((currentMockTx as ReturnType<typeof buildCandidateTx>).equipmentInventory.updateMany).toHaveBeenCalledTimes(1);
  });

  it('pula vínculo quando o ativo já não está livre', async () => {
    currentMockTx = buildCandidateTx();
    (currentMockTx as ReturnType<typeof buildCandidateTx>).contractItem.updateMany.mockResolvedValue({ count: 0 });

    const result = await applyReceiptLinks(buildIntegratorSession(), ['SN-1']);

    expect(result).toEqual({ linked: 0, skipped: 1 });
  });
});
