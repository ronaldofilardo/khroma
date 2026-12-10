import { describe, expect, it, test } from 'vitest';
import type { EquipmentRequestStatus } from './request-status';
import { getRequestStatusDisplay, partitionEquipmentRequests } from './request-partition-rules';

describe('request-partition-rules', () => {
  it('retorna listas vazias quando não há solicitações', () => {
    const result = partitionEquipmentRequests([]);
    expect(result.pending).toEqual([]);
    expect(result.escalated).toEqual([]);
    expect(result.history).toEqual([]);
  });

  it('separa PENDENTE, ENCAMINHADO_SUPORTE e histórico resolvido', () => {
    const requests = [
      { id: '1', status: 'PENDENTE' as const },
      { id: '2', status: 'ATENDIDO' as const },
      { id: '3', status: 'RECUSADO' as const },
      { id: '4', status: 'CANCELADO' as const },
      { id: '5', status: 'ENCAMINHADO_SUPORTE' as const },
    ];
    const result = partitionEquipmentRequests(requests);

    expect(result.pending.map((entry) => entry.id)).toEqual(['1']);
    expect(result.escalated.map((entry) => entry.id)).toEqual(['5']);
    expect(result.history.map((entry) => entry.id)).toEqual(['2', '3', '4']);
  });

  test.each<{ status: EquipmentRequestStatus; label: string; tone: string }>([
    { status: 'PENDENTE', label: 'Pendente', tone: 'amber' },
    { status: 'ATENDIDO', label: 'Liberado', tone: 'emerald' },
    { status: 'RECUSADO', label: 'Não liberado', tone: 'red' },
    { status: 'CANCELADO', label: 'Cancelado', tone: 'slate' },
    { status: 'ENCAMINHADO_SUPORTE', label: 'Encaminhado ao Suporte', tone: 'indigo' },
  ])('mapeia $status para "$label" ($tone)', ({ status, label, tone }) => {
    expect(getRequestStatusDisplay(status)).toEqual({ label, tone });
  });
});
