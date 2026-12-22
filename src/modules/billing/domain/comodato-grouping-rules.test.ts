import { describe, expect, it } from 'vitest';
import {
  formatOpaqueConsumerLabel,
  groupComodatoRowsByIntegratorAndClient,
  UNLINKED_CONSUMER_GROUP_KEY,
  UNLINKED_CONSUMER_GROUP_LABEL,
  type ComodatoGroupableRow,
} from './comodato-grouping-rules';

const ID_ALPHA = '11111111-1111-4111-8111-111111111111';
const ID_BETA = '22222222-2222-4222-8222-222222222222';

function makeRow(overrides: Partial<ComodatoGroupableRow> & { id: string }): ComodatoGroupableRow {
  return {
    integratorOrgId: 'org-1',
    integratorName: 'Integrador Alfa',
    consumerGroupKey: ID_ALPHA,
    consumerGroupLabel: formatOpaqueConsumerLabel(ID_ALPHA),
    activeInstallment: { amount: 25, canSendBoleto: true },
    ...overrides,
  };
}

describe('comodato-grouping-rules', () => {
  it('gera rótulo opaco determinístico sem expor trecho do UUID', () => {
    const first = formatOpaqueConsumerLabel(ID_ALPHA);
    const second = formatOpaqueConsumerLabel(ID_ALPHA);
    expect(first).toBe(second);
    expect(first).toMatch(/^Cliente #[0-9A-F]{6}$/);
    expect(first).not.toContain('111111');
  });

  it('usa rótulo padrão quando não há cliente vinculado', () => {
    expect(formatOpaqueConsumerLabel(null)).toBe(UNLINKED_CONSUMER_GROUP_LABEL);
    expect(formatOpaqueConsumerLabel(undefined)).toBe(UNLINKED_CONSUMER_GROUP_LABEL);
  });

  it('agrupa por Integrador > Cliente e soma apenas parcelas elegíveis', () => {
    const rows = [
      makeRow({ id: 'c1', consumerGroupKey: UNLINKED_CONSUMER_GROUP_KEY, consumerGroupLabel: UNLINKED_CONSUMER_GROUP_LABEL, activeInstallment: { amount: 50, canSendBoleto: true } }),
      makeRow({ id: 'c2', consumerGroupKey: ID_ALPHA, activeInstallment: { amount: 22.5, canSendBoleto: true } }),
      makeRow({ id: 'c3', consumerGroupKey: ID_ALPHA, activeInstallment: { amount: 27.5, canSendBoleto: false } }),
      makeRow({ id: 'c4', integratorOrgId: 'org-2', integratorName: 'Beta Telecom', consumerGroupKey: ID_BETA, consumerGroupLabel: formatOpaqueConsumerLabel(ID_BETA), activeInstallment: { amount: 30, canSendBoleto: true } }),
    ];
    const groups = groupComodatoRowsByIntegratorAndClient(rows);
    expect(groups).toMatchObject([
      { integratorName: 'Beta Telecom', awaitingBoletoCount: 1, awaitingBoletoAmount: 30 },
      {
        integratorName: 'Integrador Alfa',
        awaitingBoletoCount: 2,
        awaitingBoletoAmount: 72.5,
        clients: [
          { consumerGroupKey: ID_ALPHA, awaitingBoletoCount: 1, awaitingBoletoAmount: 22.5 },
          { consumerGroupKey: UNLINKED_CONSUMER_GROUP_KEY, awaitingBoletoCount: 1, awaitingBoletoAmount: 50 },
        ],
      },
    ]);
  });
});
