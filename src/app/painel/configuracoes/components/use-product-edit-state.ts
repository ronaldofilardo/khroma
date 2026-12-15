'use client';

import { useState } from 'react';
import type { ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';
import {
  parseDecimalStringToNumber,
  sanitizeDecimalInput,
  type DistributionInputs,
} from './use-product-create-state';

function sumDistribution(dist: DistributionInputs): string {
  const total =
    parseDecimalStringToNumber(dist.khroma) +
    parseDecimalStringToNumber(dist.xeqmate) +
    parseDecimalStringToNumber(dist.sierra) +
    parseDecimalStringToNumber(dist.mkt) +
    parseDecimalStringToNumber(dist.omni) +
    parseDecimalStringToNumber(dist.gestor);
  return total > 0 ? total.toFixed(2).replace('.', ',') : '';
}

function findActorValue(participations: readonly ParticipationDto[], role: string): string {
  const match = participations.find((rule) => rule.role === role);
  if (!match || match.shareAmount === null || match.shareAmount === undefined) return '';
  return String(match.shareAmount).replace('.', ',');
}

function computeNextAllowedMonths(current: readonly number[], targetMonth: number): readonly number[] {
  if (current.includes(targetMonth)) {
    return current.length <= 1 ? current : current.filter((val) => val !== targetMonth);
  }
  return [...current, targetMonth].sort((firstMonth, secondMonth) => firstMonth - secondMonth);
}

export function useProductEditState(
  product: ProductDto,
  participations: readonly ParticipationDto[],
  currentPriceAmount?: number | null,
) {
  const [isHardware, setIsHardware] = useState(product.isHardware);
  const [hasComodato, setHasComodato] = useState(product.hasComodato);
  const [allowedMonths, setAllowedMonths] = useState<readonly number[]>(() => [24, 36, 48]);

  const [distribution, setDistribution] = useState<DistributionInputs>(() => ({
    khroma: findActorValue(participations, 'KHROMA'),
    xeqmate: findActorValue(participations, 'XEQMATE'),
    sierra: findActorValue(participations, 'SIERRA'),
    mkt: findActorValue(participations, 'MKT'),
    omni: findActorValue(participations, 'OMNI'),
    gestor: findActorValue(participations, 'GESTOR'),
  }));
  const [priceAmount24, setPriceAmount24State] = useState<string>(() => {
    const base = product.pricesByTerm?.[24] ?? currentPriceAmount;
    return base != null ? base.toFixed(2).replace('.', ',') : '';
  });

  const handleHardwareChange = (checked: boolean) => {
    setIsHardware(checked);
    if (!checked) setHasComodato(false);
  };

  const handleToggleMonth = (months: number) => {
    setAllowedMonths((prev) => computeNextAllowedMonths(prev, months));
  };

  const setActorValue = (key: keyof DistributionInputs, rawValue: string) => {
    const formatted = sanitizeDecimalInput(rawValue);
    setDistribution((prev) => {
      const next = { ...prev, [key]: formatted };
      setPriceAmount24State(sumDistribution(next));
      return next;
    });
  };

  const setPriceAmount24 = (rawValue: string) => {
    setPriceAmount24State(sanitizeDecimalInput(rawValue));
  };

  return {
    isHardware,
    hasComodato,
    allowedMonths,
    distribution,
    priceAmount24,
    setHasComodato,
    handleToggleMonth,
    setActorValue,
    setPriceAmount24,
    handleHardwareChange,
  };
}
