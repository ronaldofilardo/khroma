import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppChargeMessage,
  buildWhatsAppShareUrl,
  formatInstallmentLabel,
  isPeriodEligibleForIntegratorAsaas,
  resolveAsaasPaymentDueDate,
  resolveInstallmentNumber,
} from './integrator-asaas-rules';

const TODAY = new Date('2026-12-20T12:00:00Z');

describe('integrator-asaas-rules', () => {
  it('aceita mês corrente e atrasados, rejeita mês futuro', () => {
    expect(isPeriodEligibleForIntegratorAsaas('2026-12', TODAY)).toBe(true);
    expect(isPeriodEligibleForIntegratorAsaas('2026-10', TODAY)).toBe(true);
    expect(isPeriodEligibleForIntegratorAsaas('2027-01', TODAY)).toBe(false);
    expect(isPeriodEligibleForIntegratorAsaas('invalido', TODAY)).toBe(false);
  });

  it('calcula installmentNumber a partir do mês-âncora com piso 1', () => {
    const anchor = new Date('2026-09-10T00:00:00Z');
    expect(resolveInstallmentNumber('2026-09', anchor)).toBe(1);
    expect(resolveInstallmentNumber('2026-12', anchor)).toBe(4);
    expect(resolveInstallmentNumber('2026-08', anchor)).toBe(1);
  });

  it('empurra vencimento atrasado para >= hoje preservando vencimento futuro', () => {
    expect(resolveAsaasPaymentDueDate(new Date('2026-11-10T00:00:00Z'), TODAY)).toBe('2026-12-20');
    expect(resolveAsaasPaymentDueDate(new Date('2026-12-28T00:00:00Z'), TODAY)).toBe('2026-12-28');
    expect(resolveAsaasPaymentDueDate(new Date('2026-11-10T00:00:00Z'), TODAY, '2026-12-26')).toBe('2026-12-26');
    expect(resolveAsaasPaymentDueDate(new Date('2026-11-10T00:00:00Z'), TODAY, '2026-12-01')).toBe('2026-12-20');
  });

  it('formata installmentLabel sem mencionar Khroma e respeitando 200 chars', () => {
    const label = formatInstallmentLabel({
      integratorName: 'Alpha Segurança',
      consumerName: 'Condomínio Sol',
      installmentNumber: 4,
      totalInstallments: 24,
      period: '2027-01',
    });
    expect(label).toBe('Alpha Segurança — Condomínio Sol — Parcela 4/24 (comp. 01/2027)');
    expect(label.toLowerCase()).not.toContain('khroma');
  });

  it('monta mensagem WhatsApp e link wa.me com DDD brasileiro', () => {
    const message = buildWhatsAppChargeMessage({
      integratorName: 'Alpha Segurança',
      consumerName: 'Condomínio Sol',
      installmentNumber: 4,
      totalInstallments: 24,
      period: '2027-01',
      amount: 250,
      itemsSummary: '2x Câmera, Monitoramento',
      invoiceUrl: 'https://asaas.com/i/abc',
    });
    expect(message).toContain('Alpha Segurança');
    expect(message).toContain('https://asaas.com/i/abc');
    expect(message.toLowerCase()).not.toContain('khroma');

    const url = buildWhatsAppShareUrl(message, '(11) 98888-7777');
    expect(url.startsWith('https://wa.me/5511988887777?text=')).toBe(true);
  });
});
