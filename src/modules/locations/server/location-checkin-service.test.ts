import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mockTx = vi.hoisted(() => ({
  geolocationPolicyConfig: { findFirst: vi.fn() },
  installationLocation: { findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(), create: vi.fn() },
  locationSubdivision: { findFirst: vi.fn(), create: vi.fn() },
  installationPoint: { findFirst: vi.fn(), create: vi.fn() },
  contractItem: { findMany: vi.fn(), update: vi.fn() },
  locationCheckin: { create: vi.fn() },
  auditLog: { create: vi.fn() },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback) => callback(mockTx)),
}));

import { recordLocationCheckin } from './location-checkin-service';

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const ACCOUNT_ID = '22222222-2222-4222-8222-222222222222';
const LOC_ID = '33333333-3333-4333-8333-333333333333';
const POINT_ID = '44444444-4444-4444-8444-444444444444';
const ASSET_ID = '55555555-5555-4555-8555-555555555555';

const fieldSession: Session = {
  sessionId: 'sess-1', userId: '66666666-6666-4666-8666-666666666666',
  organizationId: ORG_ID, role: 'FUNCIONARIO', scope: 'INTEGRADOR',
  email: 'campo@khroma.local', expiresAt: new Date(Date.now() + 3600000),
};

const basePayload = {
  consumerAccountId: ACCOUNT_ID, locationId: LOC_ID, pointId: POINT_ID,
  kind: 'REGISTER' as const, proofMethod: 'QR_CODE' as const, noSignal: false,
  latitude: -23.55052, longitude: -46.63331, accuracyMeters: 12,
  entries: [{ contractItemId: ASSET_ID }],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockTx.geolocationPolicyConfig.findFirst.mockResolvedValue(null);
  mockTx.installationLocation.findFirst.mockResolvedValue({
    id: LOC_ID, organizationId: ORG_ID, consumerAccountId: ACCOUNT_ID,
    latitude: null, longitude: null, accuracyMeters: null, radiusMeters: 50, addressSnapshot: 'Rua Teste, 100',
  });
  mockTx.installationLocation.findMany.mockResolvedValue([]);
  mockTx.installationLocation.create.mockResolvedValue({
    id: LOC_ID, organizationId: ORG_ID, consumerAccountId: ACCOUNT_ID,
    name: 'Hall Principal', latitude: null, longitude: null, accuracyMeters: null, radiusMeters: 50, addressSnapshot: null,
  });
  mockTx.locationSubdivision.findFirst.mockResolvedValue(null);
  mockTx.locationSubdivision.create.mockResolvedValue({ id: '77777777-7777-4777-8777-777777777777', name: 'Torre A', kind: 'OUTRO' });
  mockTx.installationPoint.findFirst.mockResolvedValue({ id: POINT_ID, locationId: LOC_ID, isIndoor: false });
  mockTx.installationPoint.create.mockResolvedValue({ id: POINT_ID, locationId: LOC_ID, name: 'Entrada', isIndoor: false });
  mockTx.contractItem.findMany.mockReset();
  mockTx.contractItem.findMany.mockResolvedValueOnce([
    { id: ASSET_ID, equipmentKitId: null, installationPointId: null, requireStrongProof: false, installedAt: null, installedBy: null },
  ]).mockResolvedValue([]);
  mockTx.locationCheckin.create.mockResolvedValue({ id: 'chk-1' });
  mockTx.contractItem.update.mockResolvedValue({});
  mockTx.auditLog.create.mockResolvedValue({});
});

describe('location-checkin-service', () => {
  it('ancora local no primeiro REGISTER e grava check-in sem lat/lng (minimização LGPD)', async () => {
    const result = await recordLocationCheckin(fieldSession, basePayload);
    expect(result).toMatchObject({ checkinId: 'chk-1', outcome: 'VALID', updatedItemIds: [ASSET_ID] });
    expect(mockTx.installationLocation.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: LOC_ID },
      data: expect.objectContaining({ latitude: -23.55052, longitude: -46.63331, accuracyMeters: 12 }),
    }));
    const createdCheckin = mockTx.locationCheckin.create.mock.calls[0]?.[0]?.data;
    expect(createdCheckin).not.toHaveProperty('latitude');
    expect(createdCheckin).not.toHaveProperty('longitude');
    expect(mockTx.contractItem.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: ASSET_ID },
      data: expect.objectContaining({ installationPointId: POINT_ID, addressSnapshot: 'Rua Teste, 100' }),
    }));
  });

  it('bloqueia anti-IDOR quando equipamento não pertence ao cliente', async () => {
    mockTx.contractItem.findMany.mockReset();
    mockTx.contractItem.findMany.mockResolvedValue([]);
    await expect(recordLocationCheckin(fieldSession, basePayload)).rejects.toThrow('não pertencem a este cliente');
  });

  it('rejeita check-in offline expirado acima da política', async () => {
    const oldCapturedAt = new Date(Date.now() - 60 * 3600000).toISOString();
    await expect(
      recordLocationCheckin(fieldSession, { ...basePayload, wasOffline: true, capturedAt: oldCapturedAt }),
    ).rejects.toThrow('Check-in offline expirado');
  });

  it('exige justificativa ao relocar equipamento para outro ponto', async () => {
    mockTx.contractItem.findMany.mockReset();
    mockTx.contractItem.findMany.mockResolvedValueOnce([
      { id: ASSET_ID, equipmentKitId: null, installationPointId: '99999999-9999-4999-8999-999999999999', requireStrongProof: false, installedAt: null, installedBy: null },
    ]).mockResolvedValue([]);
    await expect(recordLocationCheckin(fieldSession, basePayload)).rejects.toThrow('relocação');
  });

  it('grava coordenada exata no equipamento em REGISTER sem sobrescrever âncora existente (D3a)', async () => {
    mockTx.installationLocation.findFirst.mockResolvedValue({
      id: LOC_ID, organizationId: ORG_ID, consumerAccountId: ACCOUNT_ID,
      latitude: -23.5, longitude: -46.6, accuracyMeters: 20, radiusMeters: 50, addressSnapshot: 'Rua Antiga',
    });
    await recordLocationCheckin(fieldSession, basePayload);
    expect(mockTx.installationLocation.update).not.toHaveBeenCalled();
    expect(mockTx.contractItem.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: ASSET_ID },
      data: expect.objectContaining({ latitude: -23.55052, longitude: -46.63331, accuracyMeters: 12 }),
    }));
  });

  it('cria local, subdivisão e ponto sob demanda quando enviados por nome livre', async () => {
    mockTx.installationLocation.findFirst.mockResolvedValue(null);
    mockTx.installationPoint.findFirst.mockResolvedValue(null);
    const result = await recordLocationCheckin(fieldSession, {
      ...basePayload, locationId: null, pointId: null,
      locationName: 'Hall Principal', subdivisionName: 'Torre A', pointName: 'Entrada',
    });
    expect(result.outcome).toBe('VALID');
    expect(mockTx.installationLocation.create).toHaveBeenCalledTimes(1);
    expect(mockTx.locationSubdivision.create).toHaveBeenCalledTimes(1);
    expect(mockTx.installationPoint.create).toHaveBeenCalledTimes(1);
  });

  it('rejeita check-in com mais de um equipamento por vez (E1b)', async () => {
    const multiPayload = { ...basePayload, entries: [{ contractItemId: ASSET_ID }, { contractItemId: '88888888-8888-4888-8888-888888888888' }] };
    await expect(recordLocationCheckin(fieldSession, multiPayload)).rejects.toThrow('Dados inválidos');
  });
});
