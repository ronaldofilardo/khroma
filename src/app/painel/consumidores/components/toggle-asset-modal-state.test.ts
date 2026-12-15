import { describe, expect, it } from 'vitest';
import {
  isConfirmSubmitDisabled,
  isEnablingTarget,
  resolveConfirmButtonLabel,
  resolveNextAssetStatus,
} from './toggle-asset-modal-state';

describe('toggle-asset-modal-state', () => {
  it('resolve o status alvo a partir do status atual no momento da abertura', () => {
    expect(resolveNextAssetStatus('DESLIGADO')).toBe('LIGADO');
    expect(resolveNextAssetStatus('LIGADO')).toBe('DESLIGADO');
  });

  it('mantem o alvo congelado como ativacao mesmo se o ativo ja mudou para LIGADO', () => {
    const frozenTarget = resolveNextAssetStatus('DESLIGADO');

    expect(isEnablingTarget(frozenTarget)).toBe(true);
    expect(isEnablingTarget('DESLIGADO')).toBe(false);
  });

  it('desabilita o envio durante execucao ou apos sucesso para evitar segundo clique', () => {
    expect(isConfirmSubmitDisabled(false, false)).toBe(false);
    expect(isConfirmSubmitDisabled(true, false)).toBe(true);
    expect(isConfirmSubmitDisabled(false, true)).toBe(true);
    expect(isConfirmSubmitDisabled(true, true)).toBe(true);
  });

  it('exibe o rotulo correto para cada estado do modal sem inverter o fluxo', () => {
    expect(resolveConfirmButtonLabel('LIGADO', false, false)).toBe('Solicitar Boleto da 1ª Licença');
    expect(resolveConfirmButtonLabel('DESLIGADO', false, false)).toBe(
      'Confirmar Cancelamento Imediato',
    );
    expect(resolveConfirmButtonLabel('LIGADO', true, false)).toBe('Processando…');
    expect(resolveConfirmButtonLabel('LIGADO', false, true)).toBe('Concluído');
  });
});
