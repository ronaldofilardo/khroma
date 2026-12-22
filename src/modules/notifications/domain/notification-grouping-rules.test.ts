import { describe, expect, it } from 'vitest';
import type { NotificationSummaryDto } from './notification-types';
import { groupNotificationsForDisplay } from './notification-grouping-rules';

function makeEntry(overrides: Partial<NotificationSummaryDto> & { recipientId: string }): NotificationSummaryDto {
  return {
    notificationId: overrides.recipientId,
    kind: 'PENDENCIA',
    category: 'ESTOQUE',
    type: 'EQUIPMENT_REQUEST_ESCALATED',
    title: 'Pedido encaminhado ao suporte',
    body: 'Gestor encaminhou 1 unidade(s) para atendimento no estoque central.',
    href: '/painel/distribuicao?tab=dispatch',
    groupCount: 1,
    readAt: null,
    resolvedAt: null,
    createdAt: '2026-12-21T21:34:41.000Z',
    ...overrides,
  };
}

describe('groupNotificationsForDisplay', () => {
  it('agrupa pendências legadas idênticas em um único card-resumo', () => {
    const entries = [
      makeEntry({ recipientId: 'r1' }),
      makeEntry({ recipientId: 'r2' }),
      makeEntry({ recipientId: 'r3' }),
    ];
    const groups = groupNotificationsForDisplay(entries);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.items).toHaveLength(3);
    expect(groups[0]?.groupTitle).toBe('Pedidos encaminhados ao suporte');
    expect(groups[0]?.groupSummary).toContain('3 pendências agrupadas');
  });

  it('separa pendências por gestor quando há sufixo no título', () => {
    const entries = [
      makeEntry({ recipientId: 'r1', title: 'Pedido PED-001 — Gestor Alfa', body: 'KME-0205 (1 un.)' }),
      makeEntry({ recipientId: 'r2', title: 'Pedido PED-002 — Gestor Alfa', body: 'KME-0207 (2 un.)' }),
      makeEntry({ recipientId: 'r3', title: 'Pedido PED-003 — Gestor Beta', body: 'KME-0206 (1 un.)' }),
    ];
    const groups = groupNotificationsForDisplay(entries);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.groupTitle).toBe('Pedidos encaminhados ao suporte — Gestor Alfa');
    expect(groups[0]?.items).toHaveLength(2);
    expect(groups[1]?.groupTitle).toBe('Pedido PED-003 — Gestor Beta');
    expect(groups[1]?.items).toHaveLength(1);
  });

  it('mantém avisos individuais sem agrupamento', () => {
    const entries = [
      makeEntry({ recipientId: 'a1', kind: 'AVISO', type: 'PAYMENT_CONFIRMED', title: 'Pagamento confirmado' }),
      makeEntry({ recipientId: 'a2', kind: 'AVISO', type: 'PAYMENT_CONFIRMED', title: 'Pagamento confirmado' }),
    ];
    const groups = groupNotificationsForDisplay(entries);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.items).toHaveLength(1);
    expect(groups[1]?.items).toHaveLength(1);
  });
});
