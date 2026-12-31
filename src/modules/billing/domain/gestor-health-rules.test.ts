import { describe, expect, it } from 'vitest';
import {
  buildRecentPeriods,
  calculateMonthlyAdherence,
  classifyClosingHealth,
  classifyHealthSemaphore,
  classifyPortfolioClosingHealth,
} from './gestor-health-rules';

describe('gestor-health-rules', () => {
  const now = new Date('2026-12-20T15:00:00Z');
  const baseSemaphore = {
    closingStatus: 'EM_DIA' as const,
    connectionState: 'CONECTADO' as const,
    overdue1to30Count: 0,
    overdue31to60Count: 0,
    overdue60PlusCount: 0,
    openDisputesCount: 0,
    isSyncStale: false,
  };

  it('classifica fechamento EM_DIA quando nulo ou QUITADO', () => {
    expect(classifyClosingHealth(null, now)).toBe('EM_DIA');
    expect(classifyClosingHealth({ status: 'QUITADO', cutoffDate: null, dueDate: null }, now)).toBe('EM_DIA');
  });

  it('classifica fechamento aberto sem datas como PENDENTE e vencido como ATRASADO', () => {
    expect(classifyClosingHealth({ status: 'GERADO', cutoffDate: null, dueDate: null }, now)).toBe('PENDENTE');
    expect(classifyClosingHealth({ status: 'VENCIDO', cutoffDate: null, dueDate: null }, now)).toBe('ATRASADO');
    expect(
      classifyClosingHealth(
        { status: 'AGUARDANDO_PAGAMENTO', cutoffDate: new Date('2026-12-19T15:00:00Z'), dueDate: null },
        now,
      ),
    ).toBe('ATRASADO');
    expect(
      classifyClosingHealth(
        { status: 'AGUARDANDO_PAGAMENTO', cutoffDate: new Date('2026-12-21T15:00:00Z'), dueDate: null },
        now,
      ),
    ).toBe('PENDENTE');
  });

  it('classifica semáforo VERDE quando não há alertas', () => {
    expect(classifyHealthSemaphore(baseSemaphore)).toBe('VERDE');
  });

  it.each([
    ['bloqueio ativo', { hasActiveAccessBlock: true }],
    ['fechamento atrasado', { closingStatus: 'ATRASADO' as const }],
    ['erro conexão', { connectionState: 'ERRO_CONEXAO' as const }],
    ['atraso 31-60', { overdue31to60Count: 1 }],
    ['atraso >60', { overdue60PlusCount: 1 }],
  ])('classifica semáforo VERMELHO por %s', (_, override) => {
    expect(classifyHealthSemaphore({ ...baseSemaphore, ...override })).toBe('VERMELHO');
  });

  it('classifica carteira de fechamentos sem mascarar atraso antigo por novo GERADO', () => {
    expect(
      classifyPortfolioClosingHealth(
        [
          { status: 'GERADO', cutoffDate: null, dueDate: new Date('2026-12-25T15:00:00Z') },
          { status: 'VENCIDO', cutoffDate: null, dueDate: new Date('2026-11-10T15:00:00Z') },
        ],
        now,
      ),
    ).toBe('ATRASADO');
    expect(classifyPortfolioClosingHealth([], now)).toBe('EM_DIA');
  });

  it.each([
    ['pendente conexão', { connectionState: 'HABILITADO_NAO_CONECTADO' as const }],
    ['atraso 1-30', { overdue1to30Count: 2 }],
    ['fechamento pendente', { closingStatus: 'PENDENTE' as const }],
    ['contestação aberta', { openDisputesCount: 1 }],
    ['sync antigo', { isSyncStale: true }],
  ])('classifica semáforo AMARELO por %s', (_, override) => {
    expect(classifyHealthSemaphore({ ...baseSemaphore, ...override })).toBe('AMARELO');
  });

  it('calcula adimplência em quantidade ignorando parcelas CANCELADA', () => {
    const charges = [
      { period: '2026-12', status: 'PAGA' },
      { period: '2026-12', status: 'PAGA' },
      { period: '2026-12', status: 'VENCIDA' },
      { period: '2026-12', status: 'CANCELADA' },
      { period: '2026-11', status: 'VENCIDA' },
    ];
    expect(calculateMonthlyAdherence(charges, '2026-12')).toEqual({
      paidCount: 2,
      totalCount: 3,
      ratePercent: 67,
    });
    expect(calculateMonthlyAdherence([], '2026-12')).toEqual({
      paidCount: 0,
      totalCount: 0,
      ratePercent: null,
    });
  });

  it('gera lista ordenada dos últimos 6 meses em America/Sao_Paulo', () => {
    expect(buildRecentPeriods(new Date('2027-01-01T02:30:00Z'), 6)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
  });
});
