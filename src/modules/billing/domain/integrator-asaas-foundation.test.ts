import { describe, expect, it } from 'vitest';
import { getOperationalFee } from '@/modules/billing/domain/operational-fee-rules';
import { evaluateAccess } from '@/modules/billing/domain/access-evaluation-rules';
import { hasRolePermission } from '@/server/role-permissions';

describe('Fatia 1 — domínio base INTEGRADOR_ASAAS', () => {
  it.each([
    ['ASAAS', 2],
    ['OWN', 0],
    ['INTEGRADOR_ASAAS', 0],
  ] as const)('getOperationalFee(%s) retorna %d', (channel, expected) => {
    expect(getOperationalFee(channel)).toBe(expected);
  });

  it('evaluateAccess marca parcela INTEGRADOR_ASAAS como VENCIDA sem abrir bloqueio de conta', () => {
    const today = new Date('2026-12-20T12:00:00Z');
    const dueDate = new Date('2026-12-01T12:00:00Z');

    const evaluation = evaluateAccess({
      today,
      blockAfterDays: 5,
      reports: [],
      charges: [
        {
          id: 'chg-integrador-asaas',
          consumerAccountId: 'acc-1',
          dueDate,
          status: 'EMITIDA',
          blockEligible: false,
        },
      ],
    });

    expect(evaluation.overdueChargeIds).toEqual(['chg-integrador-asaas']);
    expect(evaluation.contaBlocks).toEqual([]);
  });

  it('evaluateAccess mantém bloqueio de conta para cobrança elegível vencida', () => {
    const today = new Date('2026-12-20T12:00:00Z');
    const dueDate = new Date('2026-12-01T12:00:00Z');

    const evaluation = evaluateAccess({
      today,
      blockAfterDays: 5,
      reports: [],
      charges: [
        {
          id: 'chg-legado',
          consumerAccountId: 'acc-2',
          dueDate,
          status: 'EMITIDA',
          blockEligible: true,
        },
      ],
    });

    expect(evaluation.overdueChargeIds).toEqual(['chg-legado']);
    expect(evaluation.contaBlocks).toHaveLength(1);
    expect(evaluation.contaBlocks[0]?.consumerAccountId).toBe('acc-2');
  });

  it.each([
    ['SUPORTE', true],
    ['GESTOR', true],
    ['INTEGRADOR', true],
    ['FUNCIONARIO', false],
    ['COORDENADOR', false],
    ['ESTOQUISTA', false],
  ] as const)('RBAC billing:asaas:manage para %s === %s', (role, allowed) => {
    expect(hasRolePermission(role, 'billing:asaas:manage')).toBe(allowed);
  });
});
