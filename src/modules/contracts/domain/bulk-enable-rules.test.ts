import { describe, expect, it } from 'vitest';
import { selectBulkEnableCandidates, type BulkEnableCandidate } from './bulk-enable-rules';

function buildCandidate(overrides: Partial<BulkEnableCandidate> = {}): BulkEnableCandidate {
  return {
    id: 'asset-1',
    status: 'DESLIGADO',
    activationStatus: 'DESATIVADO',
    parentItemId: null,
    equipmentKitId: null,
    replacedByItemId: null,
    isSystemManaged: false,
    isHardware: true,
    productActive: true,
    serialNumber: 'SN-100',
    hasCurrentPrice: true,
    ...overrides,
  };
}

describe('selectBulkEnableCandidates', () => {
  it('habilita hardware antes dos servicos acoplados e servicos de kit no mesmo lote', () => {
    const hardware = buildCandidate({ id: 'hw-1', equipmentKitId: 'kit-1' });
    const childService = buildCandidate({ id: 'srv-child', parentItemId: 'hw-1', isHardware: false, serialNumber: null });
    const kitService = buildCandidate({ id: 'srv-kit', equipmentKitId: 'kit-1', isHardware: false, serialNumber: null });

    const outcome = selectBulkEnableCandidates([kitService, childService, hardware]);

    expect(outcome.eligible.map((entry) => entry.id)).toEqual(['hw-1', 'srv-kit', 'srv-child']);
    expect(outcome.skippedCount).toBe(0);
  });

  it('ignora hardware sem S/N, sem preco, produto inativo ou BLOQUEADO somando skippedCount', () => {
    const noSerial = buildCandidate({ id: 'no-sn', serialNumber: null });
    const noPrice = buildCandidate({ id: 'no-price', hasCurrentPrice: false });
    const inactiveProd = buildCandidate({ id: 'inactive', productActive: false });
    const blocked = buildCandidate({ id: 'blocked', activationStatus: 'BLOQUEADO' });

    const outcome = selectBulkEnableCandidates([noSerial, noPrice, inactiveProd, blocked]);

    expect(outcome.eligible).toHaveLength(0);
    expect(outcome.skippedCount).toBe(4);
  });

  it('exclui licenca automatica do CRM e ativo substituido sem inflar skippedCount', () => {
    const crm = buildCandidate({ id: 'crm', isSystemManaged: true, isHardware: false, serialNumber: null });
    const replaced = buildCandidate({ id: 'old-hw', replacedByItemId: 'new-hw' });

    const outcome = selectBulkEnableCandidates([crm, replaced]);

    expect(outcome.eligible).toHaveLength(0);
    expect(outcome.skippedCount).toBe(0);
  });

  it('bloqueia servico filho quando o pai ja LIGADO possui produto inativo', () => {
    const inactiveParent = buildCandidate({ id: 'parent-1', status: 'LIGADO', productActive: false });
    const child = buildCandidate({ id: 'srv-1', parentItemId: 'parent-1', isHardware: false, serialNumber: null });

    const outcome = selectBulkEnableCandidates([inactiveParent, child]);

    expect(outcome.eligible).toHaveLength(0);
    expect(outcome.skippedCount).toBe(1);
  });

  it('inclui servico avulso sem pai e sem kit no passo 1', () => {
    const standaloneService = buildCandidate({ id: 'srv-solo', isHardware: false, serialNumber: null });

    const outcome = selectBulkEnableCandidates([standaloneService]);

    expect(outcome.eligible.map((entry) => entry.id)).toEqual(['srv-solo']);
    expect(outcome.skippedCount).toBe(0);
  });
});
