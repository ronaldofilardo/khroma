import { describe, expect, it } from 'vitest';
import { deriveStockLifecycleStage, selectCurrentContractRecord } from './stock-lifecycle-rules';

const baseDate = new Date('2026-01-01T00:00:00.000Z');
const laterDate = new Date('2026-06-01T00:00:00.000Z');

describe('stock-lifecycle-rules extra', () => {
  it('seleciona contrato atual priorizando LIGADO e data mais recente', () => {
    expect(selectCurrentContractRecord([])).toBeNull();
    const picked = selectCurrentContractRecord([
      { id: 'c-1', status: 'DESLIGADO', activationStatus: 'DESATIVADO', deletedAt: null, replacedByItemId: null, installedAt: laterDate, createdAt: laterDate },
      { id: 'c-2', status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null, replacedByItemId: null, installedAt: null, createdAt: baseDate },
      { id: 'c-3', status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null, replacedByItemId: null, installedAt: laterDate, createdAt: baseDate },
    ]);
    expect(picked?.id).toBe('c-3');
  });

  it('deriva estágio para serviços filhos (bloqueado, ativo, aguardando, desativado)', () => {
    const contract = {
      id: 'c-1', status: 'LIGADO' as const, activationStatus: 'ATIVO' as const,
      deletedAt: null, replacedByItemId: null, installedAt: baseDate, createdAt: baseDate,
    };

    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO', inventoryActivation: null, currentContract: contract,
      childServices: [{ status: 'LIGADO', activationStatus: 'BLOQUEADO' }],
    })).toBe('BLOCKED_DELINQUENCY');

    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO', inventoryActivation: null, currentContract: contract,
      childServices: [{ status: 'LIGADO', activationStatus: 'ATIVO' }],
    })).toBe('ACTIVE_AT_CLIENT');

    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO', inventoryActivation: null, currentContract: contract,
      childServices: [{ status: 'LIGADO', activationStatus: 'AGUARDANDO_LOCALIZACAO' }],
    })).toBe('INSTALLED_AWAITING_LICENSE');

    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO', inventoryActivation: null, currentContract: contract,
      childServices: [{ status: 'DESLIGADO', activationStatus: 'DESATIVADO' }],
    })).toBe('DEACTIVATED');
  });

  it('trata DATA_INCONSISTENCY e contrato DESLIGADO com ativação ATIVO', () => {
    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO', inventoryActivation: null, currentContract: null, childServices: [],
    })).toBe('DATA_INCONSISTENCY');

    expect(deriveStockLifecycleStage({
      inventoryStatus: 'INSTALADO',
      inventoryActivation: 'ATIVO',
      currentContract: {
        id: 'c-1', status: 'DESLIGADO', activationStatus: 'ATIVO',
        deletedAt: null, replacedByItemId: null, installedAt: baseDate, createdAt: baseDate,
      },
      childServices: [],
    })).toBe('DEACTIVATED');
  });
});
