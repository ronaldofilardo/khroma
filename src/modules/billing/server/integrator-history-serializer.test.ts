import { describe, expect, it } from 'vitest';
import { serializeHistoryPayload } from './integrator-history-serializer';

type Payload = Parameters<typeof serializeHistoryPayload>[0];
const NOW = new Date('2026-12-01T12:00:00Z');

describe('serializeHistoryPayload', () => {
  it('serializa aba auditoria', () => {
    const res = serializeHistoryPayload({
      tab: 'auditoria',
      rows: [{ id: 'a-1', action: 'CREATE', entityType: 'Org', entityId: 'o-1', createdAt: NOW, before: null, after: { name: 'A' } }],
    } as unknown as Payload);
    expect(res.auditRows).toHaveLength(1);
  });

  it('serializa abas ativacoes e cobrancas com e sem datas opcionais', () => {
    const res = serializeHistoryPayload({
      tab: 'ativacoes',
      charges: [
        { id: 'c-1', period: '2026-12', consumerAccount: { name: 'Cli' }, status: 'PAGA', channel: 'MANUAL', totalAmount: '100', dueDate: NOW, paidAt: NOW, boletoSentAt: NOW, confirmedBy: 'SUPORTE_MANUAL' },
        { id: 'c-2', period: '2026-12', consumerAccount: { name: 'Cli' }, status: 'EMITIDA', channel: 'MANUAL', totalAmount: '50', dueDate: NOW, paidAt: null, boletoSentAt: null, confirmedBy: null },
      ],
      comodatos: [{ id: 'cmd-1', product: { name: 'Cam' }, quantity: 1, totalAmount: '200', status: 'ATIVO', createdAt: NOW }],
    } as unknown as Payload);
    expect(res.chargeRows).toHaveLength(2);
    expect(res.comodatoRows).toHaveLength(1);
  });

  it('serializa abas fechamentos, bloqueios e equipamentos', () => {
    const fech = serializeHistoryPayload({
      tab: 'fechamentos',
      reports: [
        { id: 'r-1', period: '2026-12', version: 1, status: 'QUITADO', totalAmount: '300', heldAmount: '0', cutoffDate: NOW, dueDate: NOW, paidAt: NOW, generatedAt: NOW, _count: { lines: 3, complementCharges: 1 }, disputes: [{}] },
        { id: 'r-2', period: '2026-11', version: 1, status: 'GERADO', totalAmount: '100', heldAmount: '0', cutoffDate: null, dueDate: null, paidAt: null, generatedAt: NOW, _count: { lines: 1, complementCharges: 0 }, disputes: [] },
      ],
    } as unknown as Payload);
    expect(fech.closingRows).toHaveLength(2);

    const blk = serializeHistoryPayload({
      tab: 'bloqueios',
      blocks: [
        { id: 'b-1', scope: 'INTEGRADOR', reason: 'Atraso', startedAt: NOW, endedAt: NOW },
        { id: 'b-2', scope: 'CONTA', reason: 'Inad', startedAt: NOW, endedAt: null },
      ],
    } as unknown as Payload);
    expect(blk.blockRows).toHaveLength(2);

    const eq = serializeHistoryPayload({
      tab: 'equipamentos',
      requests: [{ id: 'q-1', requestCode: 'REQ-1', product: { name: 'Cam' }, quantity: 1, status: 'PENDENTE', createdAt: NOW }],
      movements: [
        { id: 'm-1', reason: 'Entrada', fromStatus: null, toStatus: 'EM_ESTOQUE', occurredAt: NOW },
        { id: 'm-2', reason: null, fromStatus: null, toStatus: 'EM_ESTOQUE', occurredAt: NOW },
      ],
    } as unknown as Payload);
    expect(eq.equipmentRows).toHaveLength(3);
  });

  it('retorna payload vazio para aba desconhecida', () => {
    const res = serializeHistoryPayload({ tab: 'outra' } as unknown as Payload);
    expect(res.auditRows).toEqual([]);
  });
});
