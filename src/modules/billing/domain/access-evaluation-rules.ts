import { addDays } from './billing-date-utils';

type ChargeSnapshot = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly dueDate: Date;
  readonly status: string;
  readonly blockEligible?: boolean;
};

type ReportSnapshot = {
  readonly id: string;
  readonly dueDate: Date | null;
  readonly status: string;
};

type AccessEvaluation = {
  /** Cobranças EMITIDA cujo vencimento passou → VENCIDA. */
  readonly overdueChargeIds: readonly string[];
  /** Contas sem quitação até o prazo da política → bloco. */
  readonly contaBlocks: readonly { readonly consumerAccountId: string; readonly reason: string }[];
  /** Relatórios AGUARDANDO_PAGAMENTO passados da data limite → VENCIDO. */
  readonly overdueReportIds: readonly string[];
  /** Relatório vencido → bloqueio de todo o integrador (D-21). */
  readonly integradorBlock: boolean;
};

/**
 * Avaliação preguiça e idempotente do acesso. Pagamento antes do prazo da
 * política nunca cria bloco (o bloco só nasce após `blockAfterDays`).
 */
function isChargePastGrace(charge: ChargeSnapshot, todayMs: number, graceDays: number): boolean {
  const unpaid = charge.blockEligible !== false && (charge.status === 'EMITIDA' || charge.status === 'VENCIDA');
  return unpaid && todayMs > addDays(charge.dueDate, graceDays).getTime();
}

export function evaluateAccess(input: {
  readonly today: Date;
  readonly charges: readonly ChargeSnapshot[];
  readonly reports: readonly ReportSnapshot[];
  readonly blockAfterDays: number;
  readonly toleranceDays?: number;
}): AccessEvaluation {
  const overdueChargeIds: string[] = [];
  const contaBlocks: { consumerAccountId: string; reason: string }[] = [];
  const blockedAccounts = new Set<string>();
  const todayMs = input.today.getTime();
  const graceDays = input.blockAfterDays + (input.toleranceDays ?? 0);

  for (const charge of input.charges) {
    if (charge.dueDate.getTime() < todayMs && charge.status === 'EMITIDA') overdueChargeIds.push(charge.id);
    if (isChargePastGrace(charge, todayMs, graceDays) && !blockedAccounts.has(charge.consumerAccountId)) {
      blockedAccounts.add(charge.consumerAccountId);
      contaBlocks.push({
        consumerAccountId: charge.consumerAccountId,
        reason: 'Cobrança do consumidor sem quitação após o prazo da política.',
      });
    }
  }

  const overdueReportIds: string[] = [];
  let integradorBlock = false;
  for (const report of input.reports) {
    if (report.dueDate === null) continue;
    const pastLimit = report.dueDate.getTime() < input.today.getTime();
    if (!pastLimit) continue;
    if (report.status === 'AGUARDANDO_PAGAMENTO') overdueReportIds.push(report.id);
    if (report.status === 'AGUARDANDO_PAGAMENTO' || report.status === 'VENCIDO') {
      integradorBlock = true;
    }
  }

  return { overdueChargeIds, contaBlocks, overdueReportIds, integradorBlock };
}
