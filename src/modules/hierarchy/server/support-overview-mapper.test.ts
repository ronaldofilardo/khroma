import { describe, expect, it } from 'vitest';
import { extractGpsSummary, mapSupportConsumerRow, summarizeAccountContracts } from './support-overview-mapper';

const FULL_ITEM = {
  status: 'LIGADO', description: 'Desc', serialNumber: 'SN-1',
  latitude: { toString: () => '-23.5' }, longitude: { toString: () => '-46.6' },
  accuracyMeters: 5, addressSnapshot: 'Rua A', installedAt: new Date('2026-12-01T00:00:00Z'),
  product: { name: 'Câmera' },
};

const EMPTY_ITEM = {
  status: 'DESLIGADO', description: 'Item avulso', serialNumber: null,
  latitude: null, longitude: null, accuracyMeters: null, addressSnapshot: null, installedAt: null,
  product: null,
};

describe('support-overview-mapper', () => {
  it('extractGpsSummary retorna nulos quando não há GPS e valores quando há', () => {
    expect(extractGpsSummary([EMPTY_ITEM]).latitude).toBeNull();
    expect(extractGpsSummary([EMPTY_ITEM, FULL_ITEM])).toMatchObject({ latitude: -23.5, longitude: -46.6, accuracyMeters: 5 });
  });

  it('summarizeAccountContracts conta produtos, seriais e licenças', () => {
    expect(summarizeAccountContracts([FULL_ITEM, EMPTY_ITEM])).toEqual({
      products: ['Câmera', 'Item avulso'],
      equipmentSerials: ['SN-1'],
      licensesOn: 1,
      licensesOff: 1,
    });
  });

  it('mapSupportConsumerRow mapeia com gestor, cobrança e sinal XEQMATE', () => {
    const orgMap = new Map([['o-1', { id: 'o-1', name: 'Int 1', phone: '(11) 99999-0000', manager: { name: 'Mgr 1' } }]]);
    const row = mapSupportConsumerRow(
      { id: 'c-1', name: 'Cli 1', organizationId: 'o-1', items: [FULL_ITEM], charges: [{ totalAmount: { toString: () => '150.5' }, status: 'PAGA' }] },
      orgMap,
      { status: 'ACTIVE' } as never,
    );
    expect(row).toMatchObject({ gestorName: 'Mgr 1', ddd: '11', latestChargeAmount: 150.5, latestChargeStatus: 'PAGA' });
  });

  it('mapSupportConsumerRow usa fallbacks quando org e cobrança estão ausentes', () => {
    const row = mapSupportConsumerRow(
      { id: 'c-2', name: 'Cli 2', organizationId: 'o-x', items: [], charges: [] },
      new Map(),
    );
    expect(row).toMatchObject({ gestorName: 'Custódia SUPORTE', integratorName: 'Integrador', latestChargeAmount: null });
  });
});
