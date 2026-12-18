import { toNumber } from '@/modules/billing/server/amount';
import type { queryIntegratorHistoryTabRaw } from './integrator-history-repository';
import type {
  HistoryAuditRow,
  HistoryBlockRow,
  HistoryChargeRow,
  HistoryClosingRow,
  HistoryComodatoRow,
  HistoryEquipmentRow,
} from './integrator-history-types';

type RawTabPayload = Awaited<ReturnType<typeof queryIntegratorHistoryTabRaw>>;

function serializeCharges(charges: Extract<RawTabPayload, { tab: 'ativacoes' | 'cobrancas' }>['charges']): HistoryChargeRow[] {
  return charges.map((chg) => ({
    id: chg.id,
    period: chg.period,
    consumerName: chg.consumerAccount.name,
    status: chg.status,
    channel: chg.channel,
    totalAmount: toNumber(chg.totalAmount),
    dueDate: chg.dueDate.toISOString(),
    paidAt: chg.paidAt ? chg.paidAt.toISOString() : null,
    boletoSentAt: chg.boletoSentAt ? chg.boletoSentAt.toISOString() : null,
    confirmedBy: chg.confirmedBy,
  }));
}

export function serializeHistoryPayload(payload: RawTabPayload) {
  const empty = {
    auditRows: [] as HistoryAuditRow[],
    chargeRows: [] as HistoryChargeRow[],
    comodatoRows: [] as HistoryComodatoRow[],
    closingRows: [] as HistoryClosingRow[],
    blockRows: [] as HistoryBlockRow[],
    equipmentRows: [] as HistoryEquipmentRow[],
  };

  if (payload.tab === 'auditoria') {
    return {
      ...empty,
      auditRows: payload.rows.map((row) => ({
        id: row.id, action: row.action, entityType: row.entityType, entityId: row.entityId,
        createdAt: row.createdAt.toISOString(), before: row.before, after: row.after,
      })),
    };
  }
  if (payload.tab === 'ativacoes' || payload.tab === 'cobrancas') {
    return {
      ...empty,
      chargeRows: serializeCharges(payload.charges),
      comodatoRows: payload.comodatos.map((cmd) => ({
        id: cmd.id, productName: cmd.product.name, quantity: cmd.quantity,
        totalAmount: toNumber(cmd.totalAmount), status: cmd.status, createdAt: cmd.createdAt.toISOString(),
      })),
    };
  }
  if (payload.tab === 'fechamentos') {
    return {
      ...empty,
      closingRows: payload.reports.map((rep) => ({
        id: rep.id, period: rep.period, version: rep.version, status: rep.status,
        totalAmount: toNumber(rep.totalAmount), heldAmount: toNumber(rep.heldAmount),
        cutoffDate: rep.cutoffDate ? rep.cutoffDate.toISOString() : null,
        dueDate: rep.dueDate ? rep.dueDate.toISOString() : null,
        paidAt: rep.paidAt ? rep.paidAt.toISOString() : null,
        generatedAt: rep.generatedAt.toISOString(),
        linesCount: rep._count.lines, openDisputesCount: rep.disputes.length, complementsCount: rep._count.complementCharges,
      })),
    };
  }
  if (payload.tab === 'bloqueios') {
    return {
      ...empty,
      blockRows: payload.blocks.map((blk) => ({
        id: blk.id, scope: blk.scope, reason: blk.reason,
        startedAt: blk.startedAt.toISOString(), endedAt: blk.endedAt ? blk.endedAt.toISOString() : null,
      })),
    };
  }
  if (payload.tab === 'equipamentos') {
    return {
      ...empty,
      equipmentRows: [
        ...(payload.requests ?? []).map((req) => ({
          id: req.id, kind: 'SOLICITACAO' as const, summary: `${req.requestCode} — ${req.product.name} (${req.quantity}x)`,
          status: req.status, occurredAt: req.createdAt.toISOString(),
        })),
        ...(payload.movements ?? []).map((mov) => ({
          id: mov.id, kind: 'MOVIMENTO' as const, summary: mov.reason ?? `${mov.fromStatus ?? 'ORIGEM'} → ${mov.toStatus}`,
          status: mov.toStatus, occurredAt: mov.occurredAt.toISOString(),
        })),
      ],
    };
  }
  return empty;
}
