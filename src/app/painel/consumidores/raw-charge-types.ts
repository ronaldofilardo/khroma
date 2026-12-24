type DecimalLike = number | string | { toString(): string };

/** Cobrança da conta usada para calcular a etapa da 1ª licença no painel. */
export type RawCharge = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly channel?: string;
  readonly status: string;
  readonly split: string;
  readonly confirmedBy: string | null;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly boletoReference?: string | null;
  readonly asaasChargeId?: string | null;
  readonly asaasInvoiceUrl?: string | null;
  readonly dueDate?: Date | null;
  readonly totalAmount?: DecimalLike | null;
  readonly items?: readonly { readonly id: string }[];
};
