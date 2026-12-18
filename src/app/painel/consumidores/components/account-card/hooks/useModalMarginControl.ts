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
  readonly isDirty?: boolean;
  readonly onMarginPercentChange: (percent: number) => void;
  readonly onIncludeProductsChange: (include: boolean) => void;
  readonly onContractTermChange: (months: ContractTermMonths) => void;
  readonly onDueDayChange?: (day: number) => void;
  readonly onResetChanges?: () => void;
};

/** Estado compartilhado das condições comerciais (prazo, vencimento, margem e base) no composer. */
export function useModalMarginControl(
  accountDueDay: number,
  commercialTerms?: AccountCommercialTermsDto,
): ModalMarginControl {
  const isLocked = Boolean(commercialTerms?.isLocked);
  const savedTerm = resolveContractTermMonths(commercialTerms?.contractTermMonths);
  const savedMargin = commercialTerms?.marginPercent ?? 0;
  const savedInclude = commercialTerms?.includeProductsInMargin ?? true;

  const [marginPercent, setMarginPercent] = useState(savedMargin);
  const [includeProducts, setIncludeProducts] = useState(savedInclude);
  const [contractTermMonths, setContractTermMonths] = useState<ContractTermMonths>(savedTerm);
  const [dueDay, setDueDay] = useState(accountDueDay);

  useEffect(() => {
    setMarginPercent(savedMargin);
    setIncludeProducts(savedInclude);
    setContractTermMonths(savedTerm);
    setDueDay(accountDueDay);
  }, [savedMargin, savedInclude, savedTerm, accountDueDay]);

  const isDirty =
    !isLocked &&
    (dueDay !== accountDueDay ||
      marginPercent !== savedMargin ||
      includeProducts !== savedInclude ||
      contractTermMonths !== savedTerm);

  const onResetChanges = () => {
    setMarginPercent(savedMargin);
    setIncludeProducts(savedInclude);
    setContractTermMonths(savedTerm);
    setDueDay(accountDueDay);
  };

  return {
    isLocked,
    marginPercent: isLocked ? savedMargin : marginPercent,
    includeProducts: isLocked ? savedInclude : includeProducts,
    contractTermMonths: isLocked ? savedTerm : contractTermMonths,
    dueDay: isLocked ? accountDueDay : dueDay,
    isDirty,
    onMarginPercentChange: setMarginPercent,
    onIncludeProductsChange: setIncludeProducts,
    onContractTermChange: setContractTermMonths,
    onDueDayChange: setDueDay,
    onResetChanges,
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
