import { describe, expect, it } from 'vitest';
import {
  calculateChargeDaysOverdue,
  classifyOverdueBucket,
  getSaoPauloDateKey,
  getSaoPauloPeriod,
  resolvePaymentOriginLabel,
} from './gestor-overdue-rules';

describe('gestor-overdue-rules', () => {
  it('usa fuso America/Sao_Paulo na virada de dia e mês', () => {
    // 23:30 BRT de 31/12/2026 = 02:30 UTC de 01/01/2027
    const lateBrt = new Date('2027-01-01T02:30:00Z');
    expect(getSaoPauloDateKey(lateBrt)).toBe('2026-12-31');
    expect(getSaoPauloPeriod(lateBrt)).toBe('2026-12');
  });

  it('calcula 0 dias de atraso para parcela PAGA, CANCELADA ou ESTORNADA', () => {
    const now = new Date('2026-12-20T15:00:00Z');
    const pastDue = new Date('2026-11-01T15:00:00Z');
    expect(calculateChargeDaysOverdue('PAGA', pastDue, now)).toBe(0);
    expect(calculateChargeDaysOverdue('CANCELADA', pastDue, now)).toBe(0);
    expect(calculateChargeDaysOverdue('ESTORNADA', pastDue, now)).toBe(0);
  });

  it('classifica parcela ainda não vencida como EM_DIA', () => {
    const now = new Date('2026-12-20T22:00:00Z'); // 19:00 BRT
    const dueSameDay = new Date('2026-12-21T01:00:00Z'); // 22:00 BRT mesmo dia
    expect(calculateChargeDaysOverdue('EMITIDA', dueSameDay, now)).toBe(0);
    expect(classifyOverdueBucket('EMITIDA', dueSameDay, now)).toBe('EM_DIA');
  });

  it('classifica faixas de atraso 1–30, 31–60 e >60 dias', () => {
    const now = new Date('2026-12-20T15:00:00Z');
    expect(classifyOverdueBucket('EMITIDA', new Date('2026-12-19T15:00:00Z'), now)).toBe('ATRASO_1_30');
    expect(classifyOverdueBucket('VENCIDA', new Date('2026-11-20T15:00:00Z'), now)).toBe('ATRASO_1_30');
    expect(classifyOverdueBucket('VENCIDA', new Date('2026-11-19T15:00:00Z'), now)).toBe('ATRASO_31_60');
    expect(classifyOverdueBucket('VENCIDA', new Date('2026-10-21T15:00:00Z'), now)).toBe('ATRASO_31_60');
    expect(classifyOverdueBucket('VENCIDA', new Date('2026-10-20T15:00:00Z'), now)).toBe('ATRASO_60_MAIS');
  });

  it.each([
    ['ASAAS_WEBHOOK', 'Asaas'],
    ['ASAAS_SYNC', 'Asaas'],
    ['MANUAL', 'Baixa manual'],
    [null, '—'],
    [undefined, '—'],
  ] as const)('traduz origem %s para %s', (source, expected) => {
    expect(resolvePaymentOriginLabel(source)).toBe(expected);
  });
});
