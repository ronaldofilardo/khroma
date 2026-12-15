'use client';

import { useState } from 'react';

export type DistributionInputs = {
  khroma: string;
  xeqmate: string;
  sierra: string;
  mkt: string;
  omni: string;
  gestor: string;
};

export function sanitizeDecimalInput(rawValue: string): string {
  let cleaned = rawValue.replace(/[^\d,.]/g, '');
  cleaned = cleaned.replace('.', ',');

  const commaParts = cleaned.split(',');
  if (commaParts.length > 2) {
    cleaned = `${commaParts[0]},${commaParts.slice(1).join('')}`;
  }

  const parts = cleaned.split(',');
  if (parts.length === 2 && parts[1] && parts[1].length > 2) {
    cleaned = `${parts[0]},${parts[1].slice(0, 2)}`;
  }

  return cleaned;
}

export function parseDecimalStringToNumber(rawValue: string): number {
  if (!rawValue) return 0;
  const parsed = Number(rawValue.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function computeNextAllowedMonths(current: readonly number[], targetMonth: number): readonly number[] {
  if (current.includes(targetMonth)) {
    return current.length <= 1 ? current : current.filter((val) => val !== targetMonth);
  }
  return [...current, targetMonth].sort((firstMonth, secondMonth) => firstMonth - secondMonth);
}

function buildInitialDistribution(initialValues?: Readonly<Record<string, string>>): DistributionInputs {
  return {
    khroma: initialValues?.['khromaRepassAmount'] ?? '',
    xeqmate: initialValues?.['xeqmateRepassAmount'] ?? '',
    sierra: initialValues?.['sierraRepassAmount'] ?? '',
    mkt: initialValues?.['mktRepassAmount'] ?? '',
    omni: initialValues?.['omniRepassAmount'] ?? '',
    gestor: initialValues?.['gestorRepassAmount'] ?? '',
  };
}

export function useProductCreateState(initialValues?: Readonly<Record<string, string>>) {
  const [isHardware, setIsHardware] = useState(initialValues?.['isHardware'] === 'true');
  const [hasComodato, setHasComodato] = useState(
    initialValues?.['isHardware'] === 'true' && initialValues?.['hasComodato'] === 'true',
  );
  const [allowedMonths, setAllowedMonths] = useState<readonly number[]>([24, 36, 48]);
  const [distribution, setDistribution] = useState<DistributionInputs>(() =>
    buildInitialDistribution(initialValues),
  );
  const [priceAmount24, setPriceAmount24State] = useState<string>(
    () => initialValues?.['priceAmount24'] ?? initialValues?.['priceAmount'] ?? '',
  );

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
      const sum =
        parseDecimalStringToNumber(next.khroma) + parseDecimalStringToNumber(next.xeqmate) +
        parseDecimalStringToNumber(next.sierra) + parseDecimalStringToNumber(next.mkt) +
        parseDecimalStringToNumber(next.omni) + parseDecimalStringToNumber(next.gestor);
      setPriceAmount24State(sum > 0 ? sum.toFixed(2).replace('.', ',') : '');
      return next;
    });
  };

  return {
    isHardware, hasComodato, allowedMonths, distribution, priceAmount24,
    setHasComodato, handleToggleMonth, setActorValue, handleHardwareChange,
    setPriceAmount24: (rawValue: string) => setPriceAmount24State(sanitizeDecimalInput(rawValue)),
  };
}
