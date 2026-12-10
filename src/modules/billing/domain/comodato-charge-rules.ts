export type ComodatoInstallmentDraft = {
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly dueDate: Date;
  readonly amount: number;
};

export function validateComodatoEmissionInput(input: {
  readonly isHardware: boolean;
  readonly equipmentPrice: number | null;
  readonly comodatoMonths: number | null;
  readonly quantity: number;
  readonly payerIsDistributor: boolean;
}): { readonly valid: boolean; readonly error?: string } {
  if (input.payerIsDistributor) {
    return { valid: false, error: 'Apenas organizações integradoras podem ser cobradas por comodato.' };
  }
  if (!input.isHardware) {
    return { valid: false, error: 'Boleto de comodato aplica-se apenas a produtos de hardware.' };
  }
  if (!input.equipmentPrice || input.equipmentPrice <= 0) {
    return { valid: false, error: 'Preço cheio do equipamento não configurado no catálogo do Suporte.' };
  }
  if (!input.comodatoMonths || input.comodatoMonths < 1) {
    return { valid: false, error: 'Número de parcelas (meses de comodato) inválido para o produto.' };
  }
  if (input.quantity < 1) {
    return { valid: false, error: 'Quantidade para cobrança de comodato deve ser positiva.' };
  }
  return { valid: true };
}

export function buildComodatoInstallments(
  totalAmount: number,
  installmentsCount: number,
  baseDate: Date,
): ComodatoInstallmentDraft[] {
  const totalCents = Math.round(totalAmount * 100);
  const baseCents = Math.floor(totalCents / installmentsCount);
  const remainderCents = totalCents - baseCents * installmentsCount;

  return Array.from({ length: installmentsCount }, (_, index) => {
    const cents = index === 0 ? baseCents + remainderCents : baseCents;
    const dueDate = new Date(
      Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() + index, baseDate.getUTCDate() + 3),
    );
    return {
      installmentNumber: index + 1,
      totalInstallments: installmentsCount,
      dueDate,
      amount: cents / 100,
    };
  });
}
