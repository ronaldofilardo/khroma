import { scaleAmounts, sumAmounts } from '@/modules/billing/domain/billing-rules';

type FaturableLineSource = {
  readonly id: string;
  readonly productId: string;
  readonly description: string;
};

type ChargeLineDraft = {
  type: 'SERVICO' | 'COMODATO' | 'FEE';
  organizationId: string;
  contractItemId: string | null;
  productId: string | null;
  comodatoInstallmentId?: string | null;
  description: string;
  quantity: number;
  amount: number;
  linkedContractItemIds: readonly string[];
};

function stripUnitSuffix(description: string): string {
  return (description ?? '').replace(/\s+#\d+$/, '').trim();
}

/**
 * Monta as linhas da cobrança (D-33 / D4): agrupa serviços por `productId`
 * somando valores e preservando os `contractItemIds` vinculados para ativação
 * e estorno exatos via `ChargeItemContractItem`.
 */
export function buildChargeLines(input: {
  readonly organizationId: string;
  readonly items: readonly FaturableLineSource[];
  readonly prices: readonly number[];
  readonly factor: number;
  readonly fee: number;
}): { lines: ChargeLineDraft[]; total: number } {
  const scaled = scaleAmounts(input.prices, input.factor);
  const grouped = new Map<
    string,
    { baseName: string; firstDescription: string; contractIds: string[]; amounts: number[] }
  >();

  input.items.forEach((asset, index) => {
    const key = asset.productId || asset.id;
    const current = grouped.get(key) ?? {
      baseName: stripUnitSuffix(asset.description),
      firstDescription: asset.description ?? '',
      contractIds: [],
      amounts: [],
    };
    current.contractIds.push(asset.id);
    current.amounts.push(scaled[index] ?? 0);
    grouped.set(key, current);
  });

  const serviceLines: ChargeLineDraft[] = Array.from(grouped.entries()).map(([productId, group]) => {
    const qty = group.contractIds.length;
    const isAggregated = qty > 1;
    const description = isAggregated
      ? `${group.baseName} — ${qty} un.`.slice(0, 200)
      : group.firstDescription.slice(0, 200);
    return {
      type: 'SERVICO',
      organizationId: input.organizationId,
      contractItemId: isAggregated ? null : (group.contractIds[0] ?? null),
      productId,
      description,
      quantity: qty,
      amount: sumAmounts(group.amounts),
      linkedContractItemIds: group.contractIds,
    };
  });

  const feeLines: ChargeLineDraft[] =
    input.fee > 0
      ? [{
          type: 'FEE', organizationId: input.organizationId, contractItemId: null, productId: null,
          description: 'Taxa operacional por boleto (Asaas) — destinada ao SUPORTE',
          quantity: 1, amount: input.fee, linkedContractItemIds: [],
        }]
      : [];
  const lines = [...serviceLines, ...feeLines];
  return { lines, total: sumAmounts(lines.map((line) => line.amount)) };
}

export function toPrismaChargeItemCreates(lines: readonly ChargeLineDraft[]) {
  return lines.map((line) => ({
    type: line.type,
    organizationId: line.organizationId,
    contractItemId: line.contractItemId,
    productId: line.productId,
    ...(line.comodatoInstallmentId ? { comodatoInstallmentId: line.comodatoInstallmentId } : {}),
    description: line.description,
    quantity: line.quantity,
    amount: line.amount,
    ...(line.linkedContractItemIds.length > 0
      ? {
          contractItemLinks: {
            create: line.linkedContractItemIds.map((contractItemId) => ({
              organizationId: line.organizationId,
              contractItemId,
            })),
          },
        }
      : {}),
  }));
}
