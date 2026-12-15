import { describe, expect, it } from 'vitest';
import { deriveLicenseBillingSummary, type LicenseChargeSnapshot } from './stock-license-rules';

const REF_NOW = new Date('2026-12-15T12:00:00Z');

const makeCharge = (patch: Partial<LicenseChargeSnapshot> = {}): LicenseChargeSnapshot => ({
  status: 'EMITIDA',
  dueDate: new Date('2026-12-25T00:00:00Z'),
  period: '2026-12',
  paidAt: null,
  boletoSentAt: null,
  integratorReportedPaidAt: null,
  ...patch,
});

describe('deriveLicenseBillingSummary', () => {
  it('retorna NOT_APPLICABLE quando não instalado', () => {
    const summary = deriveLicenseBillingSummary({ isInstalled: false, charges: [], referenceNow: REF_NOW });
    expect(summary.state).toBe('NOT_APPLICABLE');
  });

  it('ignora cobranças CANCELADA e ESTORNADA retornando NO_CHARGE', () => {
    const summary = deriveLicenseBillingSummary({
      isInstalled: true,
      charges: [makeCharge({ status: 'CANCELADA' }), makeCharge({ status: 'ESTORNADA' })],
      referenceNow: REF_NOW,
    });
    expect(summary.state).toBe('NO_CHARGE');
  });

  it.each<[Partial<LicenseChargeSnapshot>, string]>([
    [{ status: 'EMITIDA', boletoSentAt: null }, 'BOLETO_GENERATED'],
    [{ status: 'EMITIDA', boletoSentAt: new Date('2026-12-10T00:00:00Z') }, 'AWAITING_PAYMENT'],
    [{ status: 'EMITIDA', boletoSentAt: new Date('2026-12-10T00:00:00Z'), integratorReportedPaidAt: new Date('2026-12-12T00:00:00Z') }, 'PAYMENT_REPORTED'],
    [{ status: 'EMITIDA', dueDate: new Date('2026-12-01T00:00:00Z') }, 'OVERDUE'],
    [{ status: 'PAGA', paidAt: new Date('2026-12-10T00:00:00Z') }, 'UP_TO_DATE'],
  ])('classifica cobrança instalada corretamente (%j → %s)', (patch, expected) => {
    const summary = deriveLicenseBillingSummary({
      isInstalled: true,
      charges: [makeCharge(patch)],
      referenceNow: REF_NOW,
    });
    expect(summary.state).toBe(expected);
  });
});
