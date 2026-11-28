import { describe, it, expect } from 'vitest';
import {
  assertCanReceiveAsDistributor,
  assertCanDispatchToIntegrator,
  validateReceiptTransition,
  validateReturnTransition,
} from './custody-rules';

describe('Custody Rules (Cadeia de Rastreabilidade Física)', () => {
  it('permite remessa apenas se o gestor for distribuidor homologado', () => {
    expect(() => assertCanReceiveAsDistributor({ id: 'org-1', isDistributor: true })).not.toThrow();
    expect(() => assertCanReceiveAsDistributor({ id: 'org-2', isDistributor: false })).toThrow(
      'Apenas Gestores homologados como Distribuidores',
    );
  });

  it('bloqueia despacho se o integrador for de outra carteira regional', () => {
    expect(() =>
      assertCanDispatchToIntegrator({ id: 'int-1', isDistributor: false, managerId: 'gestor-A' }, 'gestor-A'),
    ).not.toThrow();

    expect(() =>
      assertCanDispatchToIntegrator({ id: 'int-2', isDistributor: false, managerId: 'gestor-B' }, 'gestor-A'),
    ).toThrow('deve pertencer obrigatoriamente à sua carteira');
  });

  it('valida confirmação de recebimento em 2 fases (Gestor e Integrador)', () => {
    const gestorOk = validateReceiptTransition('EM_TRANSITO_GESTOR', 'GESTOR');
    expect(gestorOk.valid).toBe(true);
    expect(gestorOk.nextStatus).toBe('ESTOQUE_GESTOR');

    const gestorFail = validateReceiptTransition('CONSIGNADO_INTEGRADOR', 'GESTOR');
    expect(gestorFail.valid).toBe(false);

    const intOk = validateReceiptTransition('EM_TRANSITO_INTEGRADOR', 'INTEGRADOR');
    expect(intOk.valid).toBe(true);
    expect(intOk.nextStatus).toBe('CONSIGNADO_INTEGRADOR');
  });

  it('valida devolução e retorno ao estoque do gestor distribuidor', () => {
    const returnFromInstall = validateReturnTransition('INSTALADO');
    expect(returnFromInstall.valid).toBe(true);
    expect(returnFromInstall.nextStatus).toBe('ESTOQUE_GESTOR');

    const returnFromInvalid = validateReturnTransition('EM_ESTOQUE');
    expect(returnFromInvalid.valid).toBe(false);
  });
});
