import { describe, expect, it } from 'vitest';
import { resolveActivationChargePlan } from './activation-toggle-rules';

describe('activation-toggle-rules', () => {
  it('retorna NO_OP quando não há serviços ligados (ex.: apenas hardware pai)', () => {
    expect(
      resolveActivationChargePlan({
        hasServiceItems: false,
        openDraftChargeId: null,
        hasAnyActiveCharge: false,
        hasUnbilledServices: false,
      }),
    ).toBe('NO_OP');
  });

  it('retorna RECOMPOSE_DRAFT quando existe cobrança aberta ainda sem boleto enviado', () => {
    expect(
      resolveActivationChargePlan({
        hasServiceItems: true,
        openDraftChargeId: 'charge-draft-1',
        hasAnyActiveCharge: true,
        hasUnbilledServices: true,
      }),
    ).toBe('RECOMPOSE_DRAFT');
  });

  it('retorna CREATE_FIRST quando não há cobrança ativa na conta', () => {
    expect(
      resolveActivationChargePlan({
        hasServiceItems: true,
        openDraftChargeId: null,
        hasAnyActiveCharge: false,
        hasUnbilledServices: true,
      }),
    ).toBe('CREATE_FIRST');
  });

  it('retorna CREATE_COMPLEMENTARY quando cobrança anterior já foi enviada e há novos serviços', () => {
    expect(
      resolveActivationChargePlan({
        hasServiceItems: true,
        openDraftChargeId: null,
        hasAnyActiveCharge: true,
        hasUnbilledServices: true,
      }),
    ).toBe('CREATE_COMPLEMENTARY');
  });
});
