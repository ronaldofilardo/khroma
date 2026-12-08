import { describe, expect, it } from 'vitest';
import { isActivationCharge, isOpenCharge } from './activation-charge-rules';

describe('activation-charge-rules', () => {
  it('isActivationCharge é true quando nenhuma cobrança anterior foi paga', () => {
    expect(isActivationCharge({ priorPaidChargesCount: 0 })).toBe(true);
  });

  it('isActivationCharge é false quando já houve quitação anterior', () => {
    expect(isActivationCharge({ priorPaidChargesCount: 1 })).toBe(false);
  });

  it('cobrança separada (equipamentos/serviços) é sempre de ativação', () => {
    expect(isActivationCharge({ priorPaidChargesCount: 1, split: 'EQUIPAMENTO' })).toBe(true);
    expect(isActivationCharge({ priorPaidChargesCount: 2, split: 'SERVICO' })).toBe(true);
  });

  it('isOpenCharge reconhece EMITIDA e VENCIDA', () => {
    expect(isOpenCharge('EMITIDA')).toBe(true);
    expect(isOpenCharge('VENCIDA')).toBe(true);
  });

  it('isOpenCharge rejeita estados fora do fluxo', () => {
    expect(isOpenCharge('PAGA')).toBe(false);
    expect(isOpenCharge('CANCELADA')).toBe(false);
    expect(isOpenCharge('ESTORNADA')).toBe(false);
  });
});
