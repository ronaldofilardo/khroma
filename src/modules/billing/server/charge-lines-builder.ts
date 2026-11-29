import { scaleAmounts, sumAmounts } from '@/modules/billing/domain/billing-rules';

type FaturableLineSource = {
  readonly id: string;
  readonly productId: string;
  readonly description: string;
};

type ChargeLineDraft = {
  type: 'SERVICO' | 'FEE';
  organizationId: string;
  contractItemId: string | null;
  productId: string | null;
  description: string;
  amount: number;
};

/**
 * Monta as linhas da cobrança (D-33): serviços escalados pelo fator pró-rata
 * e, quando houver taxa de canal, a linha FEE operacional por boleto.
 */
export function buildChargeLines(input: {
  readonly organizationId: string;
  readonly items: readonly FaturableLineSource[];
  readonly prices: readonly number[];
  readonly factor: number;
  readonly fee: number;
}): { lines: ChargeLineDraft[]; total: number } {
  const scaled = scaleAmounts(input.prices, input.factor);
  const serviceLines: ChargeLineDraft[] = input.items.map((asset, index) => ({
    type: 'SERVICO',
    organizationId: input.organizationId,
    contractItemId: asset.id,
    productId: asset.productId,
    description: asset.description,
    amount: scaled[index] ?? 0,
  }));
  const feeLines: ChargeLineDraft[] =
    input.fee > 0
      ? [
          {
            type: 'FEE',
            organizationId: input.organizationId,
            contractItemId: null,
            productId: null,
            description: 'Taxa operacional por boleto (Asaas) — destinada ao SUPORTE',
            amount: input.fee,
          },
        ]
      : [];
  const lines = [...serviceLines, ...feeLines];
  return { lines, total: sumAmounts(lines.map((line) => line.amount)) };
}
