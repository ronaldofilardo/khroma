export const MIN_ASAAS_CHARGE_AMOUNT = 5;

function toYearMonth(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Aceita competência corrente ou atrasada (AAAA-MM); rejeita meses futuros. */
export function isPeriodEligibleForIntegratorAsaas(period: string, today: Date): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return false;
  return period <= toYearMonth(today);
}

/** Diferença em meses inteiros entre competência e mês-âncora + 1 (mínimo 1). */
export function resolveInstallmentNumber(period: string, anchorDate: Date): number {
  const [yearPart, monthPart] = period.split('-');
  const targetYear = Number(yearPart);
  const targetMonth = Number(monthPart);
  const diff = (targetYear - anchorDate.getUTCFullYear()) * 12 + (targetMonth - (anchorDate.getUTCMonth() + 1));
  return Math.max(1, diff + 1);
}

/** Garante vencimento enviado ao Asaas >= hoje (AAAA-MM-DD). */
export function resolveAsaasPaymentDueDate(originalDueDate: Date, today: Date, overrideDueDate?: string): string {
  const todayIso = today.toISOString().slice(0, 10);
  if (overrideDueDate && /^\d{4}-\d{2}-\d{2}$/.test(overrideDueDate)) {
    return overrideDueDate >= todayIso ? overrideDueDate : todayIso;
  }
  const origIso = originalDueDate.toISOString().slice(0, 10);
  return origIso >= todayIso ? origIso : todayIso;
}

/** Rótulo fixo (≤ 200 chars), sempre com o nome do integrador e nunca "Khroma". */
export function formatInstallmentLabel(input: {
  readonly integratorName: string;
  readonly consumerName: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly period: string;
}): string {
  const [yearPart, monthPart] = input.period.split('-');
  const comp = `${monthPart}/${yearPart}`;
  const raw = `${input.integratorName} — ${input.consumerName} — Parcela ${input.installmentNumber}/${input.totalInstallments} (comp. ${comp})`;
  return raw.slice(0, 200);
}

export function buildWhatsAppChargeMessage(input: {
  readonly integratorName: string;
  readonly consumerName: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly period: string;
  readonly amount: number;
  readonly itemsSummary: string;
  readonly invoiceUrl: string;
}): string {
  const [yearPart, monthPart] = input.period.split('-');
  const valueStr = input.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const detail = input.itemsSummary.trim().length > 0 ? `\nReferente a: ${input.itemsSummary.trim()}` : '';
  return `Olá, ${input.consumerName}! Segue a cobrança de ${input.integratorName} — Parcela ${input.installmentNumber}/${input.totalInstallments} (comp. ${monthPart}/${yearPart}), no valor de ${valueStr}.${detail}\n\nPague via Pix, boleto ou cartão no link:\n${input.invoiceUrl}`;
}

export function buildWhatsAppShareUrl(message: string, phone?: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  const fullPhone = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  const target = fullPhone.length >= 12 ? `https://wa.me/${fullPhone}` : 'https://wa.me/';
  return `${target}?text=${encodeURIComponent(message)}`;
}
