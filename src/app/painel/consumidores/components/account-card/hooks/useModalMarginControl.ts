'use client';

import { useEffect, useState } from 'react';
import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';
import {
  resolveContractTermMonths,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';
import { calculateMarginBreakdown } from '@/modules/billing/domain/integrator-margin-rules';
import { calculateSecondInstallment } from '@/modules/billing/domain/second-installment-rules';

export type ModalMarginControl = {
  readonly isLocked: boolean;
  readonly marginPercent: number;
  readonly includeProducts: boolean;
  readonly contractTermMonths: ContractTermMonths;
  readonly dueDay: number;
  readonly onMarginPercentChange: (percent: number) => void;
  readonly onIncludeProductsChange: (include: boolean) => void;
  readonly onContractTermChange: (months: ContractTermMonths) => void;
};

/** Estado compartilhado da margem (%) dentro do composer da conta (vencimento somente leitura). */
export function useModalMarginControl(
  accountDueDay: number,
  commercialTerms?: AccountCommercialTermsDto,
): ModalMarginControl {
  const isLocked = Boolean(commercialTerms?.isLocked);
  const initialTerm = resolveContractTermMonths(commercialTerms?.contractTermMonths);
  const [marginPercent, setMarginPercent] = useState(commercialTerms?.marginPercent ?? 0);
  const [includeProducts, setIncludeProducts] = useState(commercialTerms?.includeProductsInMargin ?? true);
  const [contractTermMonths, setContractTermMonths] = useState<ContractTermMonths>(initialTerm);

  useEffect(() => {
    if (commercialTerms?.isLocked) {
      setMarginPercent(commercialTerms.marginPercent);
      setIncludeProducts(commercialTerms.includeProductsInMargin);
      setContractTermMonths(resolveContractTermMonths(commercialTerms.contractTermMonths));
    } else if (commercialTerms && !commercialTerms.isLocked) {
      setMarginPercent(0);
      setIncludeProducts(true);
      setContractTermMonths(resolveContractTermMonths(commercialTerms.contractTermMonths));
    }
  }, [commercialTerms]);

  return {
    isLocked,
    marginPercent: isLocked ? (commercialTerms?.marginPercent ?? marginPercent) : marginPercent,
    includeProducts: isLocked ? (commercialTerms?.includeProductsInMargin ?? includeProducts) : includeProducts,
    contractTermMonths: isLocked ? initialTerm : contractTermMonths,
    dueDay: accountDueDay,
    onMarginPercentChange: setMarginPercent,
    onIncludeProductsChange: setIncludeProducts,
    onContractTermChange: setContractTermMonths,
  };
}

/** Calcula o breakdown de margem e 2ª parcela pro-rata sem incluir Licença CRM. */
export function computeModalMarginSummary(
  marginControl: ModalMarginControl,
  equipmentAmount: number,
  servicesAmount: number,
  crmAmount: number,
) {
  const effectiveIncludeProducts = marginControl.includeProducts;
  const marginBase = (effectiveIncludeProducts ? equipmentAmount : 0) + servicesAmount;
  const breakdown = calculateMarginBreakdown({
    khromaLicensePrice: marginBase,
    comodatoAmount: 0,
    monthlyServicesAmount: 0,
    marginPercent: marginControl.marginPercent,
  });
  const fixedEquipment = effectiveIncludeProducts ? 0 : Number(equipmentAmount.toFixed(2));
  const finalMonthly = Number((fixedEquipment + breakdown.finalClientAmount + crmAmount).toFixed(2));
  const secondInstallment =
    finalMonthly > 0
      ? calculateSecondInstallment({
          baseMonthly: finalMonthly,
          activationDate: new Date(),
          dueDay: marginControl.dueDay,
        })
      : null;
  return { breakdown, fixedEquipment, finalMonthly, secondInstallment };
}
