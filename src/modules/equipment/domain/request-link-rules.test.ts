import { describe, expect, it } from 'vitest';
import { resolveActiveRequestCodes } from './request-link-rules';

const sampleFulfillments = [
  {
    request: {
      id: 'req-2',
      requestCode: 'PED-2026-00012',
      originRequest: { id: 'req-1', requestCode: 'PED-2026-00011' },
    },
  },
];

describe('resolveActiveRequestCodes', () => {
  it('retorna requestCode e originRequestCode em status de ciclo ativo', () => {
    const result = resolveActiveRequestCodes('EM_TRANSITO_GESTOR', sampleFulfillments);
    expect(result).toEqual({
      activeRequestCode: 'PED-2026-00012',
      originRequestCode: 'PED-2026-00011',
    });
  });

  it('oculta códigos de ciclo encerrado quando o equipamento voltou a EM_ESTOQUE', () => {
    const result = resolveActiveRequestCodes('EM_ESTOQUE', sampleFulfillments);
    expect(result).toEqual({ activeRequestCode: null, originRequestCode: null });
  });

  it('oculta códigos quando o equipamento foi BAIXADO', () => {
    const result = resolveActiveRequestCodes('BAIXADO', sampleFulfillments);
    expect(result).toEqual({ activeRequestCode: null, originRequestCode: null });
  });

  it('retorna nulo quando não há fulfillments vinculados', () => {
    const result = resolveActiveRequestCodes('CONSIGNADO_INTEGRADOR', []);
    expect(result).toEqual({ activeRequestCode: null, originRequestCode: null });
  });
});
