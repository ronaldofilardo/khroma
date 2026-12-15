import { describe, expect, it } from 'vitest';
import {
  deriveStockLifecycleStage,
  selectCurrentContractRecord,
  type ActivationStateValue,
  type TrackingContractCandidate,
} from './stock-lifecycle-rules';
import type { EquipmentStatus } from './equipment-status';

const makeContract = (patch: Partial<TrackingContractCandidate> = {}): TrackingContractCandidate => ({
  id: 'ci-1',
  status: 'LIGADO',
  activationStatus: 'AGUARDANDO_PAGAMENTO',
  deletedAt: null,
  replacedByItemId: null,
  installedAt: new Date('2026-12-01T10:00:00Z'),
  createdAt: new Date('2026-12-01T09:00:00Z'),
  ...patch,
});

describe('deriveStockLifecycleStage', () => {
  it.each<[EquipmentStatus, string]>([
    ['RMA_DEFEITO', 'RMA'],
    ['BAIXADO', 'WRITTEN_OFF'],
    ['EM_ESTOQUE', 'CENTRAL_STOCK'],
    ['EM_TRANSITO_GESTOR', 'IN_TRANSIT_MANAGER'],
    ['ESTOQUE_GESTOR', 'WITH_MANAGER'],
    ['EM_TRANSITO_INTEGRADOR', 'IN_TRANSIT_INTEGRATOR'],
    ['CONSIGNADO_INTEGRADOR', 'WITH_INTEGRATOR'],
  ])('mapeia status não instalado %s para %s', (inventoryStatus, expected) => {
    const stage = deriveStockLifecycleStage({
      inventoryStatus,
      inventoryActivation: null,
      currentContract: null,
      childServices: [],
    });
    expect(stage).toBe(expected);
  });

  it('retorna DATA_INCONSISTENCY quando INSTALADO sem ContractItem atual', () => {
    const stage = deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO',
      inventoryActivation: null,
      currentContract: null,
      childServices: [],
    });
    expect(stage).toBe('DATA_INCONSISTENCY');
  });

  it.each<[ActivationStateValue, string]>([
    ['ATIVO', 'ACTIVE_AT_CLIENT'],
    ['AGUARDANDO_PAGAMENTO', 'INSTALLED_AWAITING_LICENSE'],
    ['BLOQUEADO', 'BLOCKED_DELINQUENCY'],
    ['DESATIVADO', 'DEACTIVATED'],
  ])('prioriza ativação dos childServices (%s → %s)', (svcActivation, expected) => {
    const stage = deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO',
      inventoryActivation: null,
      currentContract: makeContract({ activationStatus: 'DESATIVADO' }),
      childServices: [{ status: 'LIGADO', activationStatus: svcActivation }],
    });
    expect(stage).toBe(expected);
  });

  it('prioriza BLOQUEADO sobre ATIVO quando há múltiplos serviços filhos', () => {
    const stage = deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO',
      inventoryActivation: 'ATIVO',
      currentContract: makeContract(),
      childServices: [
        { status: 'LIGADO', activationStatus: 'ATIVO' },
        { status: 'LIGADO', activationStatus: 'BLOQUEADO' },
      ],
    });
    expect(stage).toBe('BLOCKED_DELINQUENCY');
  });

  it('seleciona ContractItem ativo não substituído preferindo LIGADO', () => {
    const selected = selectCurrentContractRecord([
      makeContract({ id: 'old-rma', replacedByItemId: 'ci-2' }),
      makeContract({ id: 'off', status: 'DESLIGADO', installedAt: new Date('2026-12-10T00:00:00Z') }),
      makeContract({ id: 'on', status: 'LIGADO', installedAt: new Date('2026-12-05T00:00:00Z') }),
    ]);
    expect(selected?.id).toBe('on');
  });
});
