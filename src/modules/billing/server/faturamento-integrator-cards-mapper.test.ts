import { describe, expect, it } from 'vitest';
import { buildIntegratorBillingCard } from './faturamento-integrator-cards-mapper';

type OrgArg = Parameters<typeof buildIntegratorBillingCard>[0];
type RawArg = Parameters<typeof buildIntegratorBillingCard>[1];
type ReportArg = Parameters<typeof buildIntegratorBillingCard>[4] extends ReadonlyMap<string, infer V> ? V : never;

describe('buildIntegratorBillingCard', () => {
  it('monta card com fechamento, disputas e contadores de boleto/confirmação', () => {
    const org = {
      id: 'i-1', name: 'Int Alfa', managerId: 'm-1', manager: { name: 'Mgr 1' },
      inCustody: false, settlementDay: 10,
      users: [{ role: 'INTEGRADOR', status: 'ACTIVE', fullName: 'João', email: 'j@a.com' }],
    } as unknown as OrgArg;

    const raw = {
      openCharges: [
        { organizationId: 'i-1', consumerAccountId: 'ca-1', split: null, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, confirmedBy: null },
        { organizationId: 'i-1', consumerAccountId: 'ca-2', split: null, status: 'EMITIDA', boletoSentAt: new Date(), integratorReportedPaidAt: new Date(), confirmedBy: null },
        { organizationId: 'i-other', consumerAccountId: 'ca-3', split: null, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, confirmedBy: null },
        { organizationId: 'i-1', consumerAccountId: 'ca-paid', split: null, status: 'EMITIDA', boletoSentAt: null, integratorReportedPaidAt: null, confirmedBy: null },
      ],
    } as unknown as RawArg;

    const rep = {
      id: 'r-1', version: 2, status: 'AGUARDANDO_PAGAMENTO',
      cutoffDate: new Date('2026-12-05T00:00:00Z'), dueDate: new Date('2026-12-10T00:00:00Z'),
      totalAmount: '300', heldAmount: '50', disputes: [{}, {}],
    } as unknown as ReportArg;

    const card = buildIntegratorBillingCard(
      org, raw, new Set(['i-1']), new Map([['ca-paid', 1]]), new Map([['i-1', rep]]),
    );
    expect(card).toMatchObject({
      isBlocked: true, managerName: 'Mgr 1',
      awaitingBoletoCount: 1, awaitingConfirmationCount: 1,
      closing: { netAmount: 250, openDisputesCount: 2 },
    });
  });

  it('monta card sem fechamento nem gestor', () => {
    const org = {
      id: 'i-2', name: 'Int Beta', managerId: null, manager: null,
      inCustody: true, settlementDay: null, users: [],
    } as unknown as OrgArg;
    const card = buildIntegratorBillingCard(org, { openCharges: [] } as unknown as RawArg, new Set(), new Map(), new Map());
    expect(card).toMatchObject({ managerName: null, closing: null, awaitingBoletoCount: 0 });
  });
});
