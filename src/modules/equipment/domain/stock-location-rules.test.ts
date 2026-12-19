import { describe, expect, it } from 'vitest';
import type { TrackingContractCandidate } from './stock-tracking-stage-types';
import {
  deriveEffectiveActivationStatus,
  formatBrazilianCep,
  resolveEquipmentLocation,
} from './stock-location-rules';

const ACTIVE_CONTRACT: TrackingContractCandidate = {
  id: 'ci-1',
  status: 'LIGADO',
  activationStatus: 'ATIVO',
  deletedAt: null,
  replacedByItemId: null,
  installedAt: new Date('2026-12-01T10:00:00Z'),
  createdAt: new Date('2026-12-01T09:00:00Z'),
};

describe('deriveEffectiveActivationStatus', () => {
  it('retorna null quando equipamento não está instalado ou sem contrato', () => {
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'EM_ESTOQUE', inventoryActivation: null, currentContract: null, childServices: [],
    })).toBeNull();
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'INSTALADO', inventoryActivation: 'ATIVO', currentContract: null, childServices: [],
    })).toBeNull();
  });

  it('aplica precedência BLOQUEADO > ATIVO > AGUARDANDO_PAGAMENTO > AGUARDANDO_LOCALIZACAO > DESATIVADO', () => {
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'INSTALADO', inventoryActivation: 'ATIVO', currentContract: ACTIVE_CONTRACT,
      childServices: [
        { status: 'LIGADO', activationStatus: 'AGUARDANDO_LOCALIZACAO' },
        { status: 'LIGADO', activationStatus: 'BLOQUEADO' },
      ],
    })).toBe('BLOQUEADO');
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'INSTALADO', inventoryActivation: 'DESATIVADO', currentContract: ACTIVE_CONTRACT,
      childServices: [
        { status: 'LIGADO', activationStatus: 'AGUARDANDO_LOCALIZACAO' },
        { status: 'LIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' },
      ],
    })).toBe('AGUARDANDO_PAGAMENTO');
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'INSTALADO', inventoryActivation: 'DESATIVADO', currentContract: ACTIVE_CONTRACT,
      childServices: [{ status: 'LIGADO', activationStatus: 'AGUARDANDO_LOCALIZACAO' }],
    })).toBe('AGUARDANDO_LOCALIZACAO');
  });

  it('retorna DESATIVADO quando hardware está DESLIGADO e licença está ATIVO', () => {
    const offContract: TrackingContractCandidate = { ...ACTIVE_CONTRACT, status: 'DESLIGADO' };
    expect(deriveEffectiveActivationStatus({
      inventoryStatus: 'INSTALADO', inventoryActivation: 'ATIVO', currentContract: offContract, childServices: [],
    })).toBe('DESATIVADO');
  });
});

describe('resolveEquipmentLocation e formatBrazilianCep', () => {
  it('oculta CEP e GPS quando includeLocation é false (minimização LGPD)', () => {
    expect(resolveEquipmentLocation({
      includeLocation: false, latitude: -23.5, longitude: -46.6, accuracyMeters: 12, consumerCep: '01310100',
    })).toEqual({ gps: null, consumerCep: null, locationPrecision: 'NONE' });
  });

  it('prioriza GPS sobre CEP e retorna precisão e timestamp', () => {
    const installedAt = new Date('2026-12-10T12:00:00Z');
    const resolved = resolveEquipmentLocation({
      includeLocation: true, latitude: '-23.55052', longitude: '-46.63331', accuracyMeters: 8, installedAt, consumerCep: '01310100',
    });
    expect(resolved.locationPrecision).toBe('GPS');
    expect(resolved.gps).toEqual({ latitude: -23.55052, longitude: -46.63331, accuracyMeters: 8, installedAtIso: '2026-12-10T12:00:00.000Z' });
    expect(resolved.consumerCep).toBe('01310100');
  });

  it('retorna CEP_ONLY sem GPS e NONE quando campos são indefinidos ou vazios', () => {
    expect(resolveEquipmentLocation({ includeLocation: true, consumerCep: '01310-100' }))
      .toEqual({ gps: null, consumerCep: '01310-100', locationPrecision: 'CEP_ONLY' });
    expect(resolveEquipmentLocation({ includeLocation: true, latitude: undefined, longitude: undefined, consumerCep: '   ' }))
      .toEqual({ gps: null, consumerCep: null, locationPrecision: 'NONE' });
  });

  it('formata CEP brasileiro de 8 dígitos como XXXXX-XXX', () => {
    expect(formatBrazilianCep('01310100')).toBe('01310-100');
    expect(formatBrazilianCep('01310-100')).toBe('01310-100');
  });
});
