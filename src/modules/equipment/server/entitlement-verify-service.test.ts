import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { verifyRealEntitlement } from './entitlement-verify-service';

const loadSnapMock = vi.hoisted(() => vi.fn());
const loadFlagsMock = vi.hoisted(() => vi.fn());
const findEqMock = vi.hoisted(() => vi.fn());
const buildEnvMock = vi.hoisted(() => vi.fn().mockReturnValue({ eventId: 'evt-1' }));

vi.mock('./entitlement-verify-queries', () => ({
  loadContractSnapshot: loadSnapMock,
  loadFinancialFlags: loadFlagsMock,
}));
vi.mock('./equipment-repository', () => ({ findEquipmentBySerial: findEqMock }));
vi.mock('./xeqmate-envelope-builder', () => ({ buildSignedXeqmateEnvelope: buildEnvMock }));

const BASE_TX = { equipmentInventory: {} } as unknown as TenantTransaction;

describe('verifyRealEntitlement', () => {
  it('verifica sem contrato e sem equipamento encontrado', async () => {
    loadSnapMock.mockResolvedValueOnce(null);
    findEqMock.mockResolvedValueOnce(null);
    const result = await verifyRealEntitlement(BASE_TX, { serialNumber: 'SN-1' });
    expect(result.metadata.hardwareOrigin).toBe('KHROMA');
    expect(result.envelope).toEqual({ eventId: 'evt-1' });
  });

  it('verifica hardware de terceiro vinculado a item pai com flags financeiras', async () => {
    loadSnapMock.mockResolvedValueOnce({
      id: 'ci-1', organizationId: 'o-1', consumerAccountId: 'ca-1', status: 'LIGADO',
      activationStatus: 'ATIVO', serialNumber: null, isThirdPartyHardware: false,
      parentItem: { serialNumber: 'SN-PAI', isThirdPartyHardware: true, product: { code: 'P-1', name: 'Cam', comodatoMonths: 12 } },
      product: { code: 'SVC', name: 'Svc', isHardware: false, comodatoMonths: null },
      thirdPartyName: null,
    });
    findEqMock.mockResolvedValueOnce({
      status: 'INSTALADO', activationStatus: 'ATIVO', currentConsumerAccountId: 'ca-1',
      product: { code: 'P-1', name: 'Cam' }, comodatoMonthsTotal: 12, comodatoMonthsElapsed: 2,
    });
    loadFlagsMock.mockResolvedValueOnce({ hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false });
    const result = await verifyRealEntitlement(BASE_TX, { contractItemId: 'ci-1' });
    expect(result.metadata.hardwareOrigin).toBe('THIRD_PARTY');
    expect(result.signal.authorized).toBe(true);
  });

  it('verifica equipamento ativo sem contrato vinculado', async () => {
    loadSnapMock.mockResolvedValueOnce(null);
    findEqMock.mockResolvedValueOnce({
      status: 'INSTALADO', activationStatus: 'ATIVO', currentConsumerAccountId: 'ca-9',
      product: { code: 'EQ-9', name: 'Totem' }, comodatoMonthsTotal: 24, comodatoMonthsElapsed: 1,
    });
    const result = await verifyRealEntitlement(BASE_TX, { serialNumber: 'SN-9' });
    expect(result.metadata.productCode).toBe('EQ-9');
  });
});
